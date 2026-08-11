CREATE OR REPLACE FUNCTION public.guard_account_config_updates()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  -- Payments run through security-definer functions (current_user = table owner)
  -- and the admin panel writes with the service role, so both are unaffected.
  IF current_user IN ('anon', 'authenticated') THEN
    IF NEW.available_balance IS DISTINCT FROM OLD.available_balance
       OR NEW.holder_name IS DISTINCT FROM OLD.holder_name
       OR NEW.account_number IS DISTINCT FROM OLD.account_number
       OR NEW.ifsc IS DISTINCT FROM OLD.ifsc
       OR NEW.bank_id IS DISTINCT FROM OLD.bank_id THEN
      RAISE EXCEPTION 'Account details can only be changed by an administrator';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_account_config_updates ON public.accounts;
CREATE TRIGGER guard_account_config_updates
BEFORE UPDATE ON public.accounts
FOR EACH ROW EXECUTE FUNCTION public.guard_account_config_updates();