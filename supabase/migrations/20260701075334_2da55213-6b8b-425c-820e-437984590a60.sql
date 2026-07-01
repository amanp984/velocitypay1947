ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS extras jsonb NOT NULL DEFAULT '{}'::jsonb;

UPDATE public.app_settings SET extras = COALESCE(extras, '{}'::jsonb) WHERE id = 'global';