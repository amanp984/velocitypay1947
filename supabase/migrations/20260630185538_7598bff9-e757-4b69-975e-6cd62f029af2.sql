-- 1. Extra columns on accounts for Account Type + Active toggle (admin-editable)
ALTER TABLE public.accounts
  ADD COLUMN IF NOT EXISTS account_type text NOT NULL DEFAULT 'Savings',
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- 2. Global app settings (theme + receipt settings). Single shared row.
CREATE TABLE IF NOT EXISTS public.app_settings (
  id text PRIMARY KEY DEFAULT 'global',
  theme_mode text NOT NULL DEFAULT 'light',
  accent text NOT NULL DEFAULT 'blue',
  receipt_powered_by text NOT NULL DEFAULT 'Powered by UPI',
  receipt_footer text NOT NULL DEFAULT 'This is a system generated receipt.',
  receipt_bank_name text NOT NULL DEFAULT 'FreedomPay',
  receipt_theme text NOT NULL DEFAULT 'classic',
  success_message text NOT NULL DEFAULT 'Payment Successful',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.app_settings TO anon, authenticated;
GRANT ALL ON public.app_settings TO service_role;

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Anyone can read the global settings; writes happen only via the admin
-- server function using the service role (which bypasses RLS).
CREATE POLICY "app_settings readable by all"
  ON public.app_settings FOR SELECT
  TO anon, authenticated
  USING (true);

INSERT INTO public.app_settings (id) VALUES ('global')
  ON CONFLICT (id) DO NOTHING;

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS update_app_settings_updated_at ON public.app_settings;
CREATE TRIGGER update_app_settings_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Realtime: full row images + add tables to the realtime publication
ALTER TABLE public.banks REPLICA IDENTITY FULL;
ALTER TABLE public.accounts REPLICA IDENTITY FULL;
ALTER TABLE public.beneficiaries REPLICA IDENTITY FULL;
ALTER TABLE public.transactions REPLICA IDENTITY FULL;
ALTER TABLE public.app_settings REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;
END $$;

ALTER PUBLICATION supabase_realtime ADD TABLE public.banks;
ALTER PUBLICATION supabase_realtime ADD TABLE public.accounts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.beneficiaries;
ALTER PUBLICATION supabase_realtime ADD TABLE public.transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.app_settings;