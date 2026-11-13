CREATE OR REPLACE FUNCTION public.guard_account_config_updates()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  -- Payment balance changes occur inside process_payment as the table owner;
  -- direct user-role edits remain blocked for every administrator-managed field.
  IF current_user IN ('anon', 'authenticated') THEN
    IF NEW.available_balance IS DISTINCT FROM OLD.available_balance
       OR NEW.holder_name IS DISTINCT FROM OLD.holder_name
       OR NEW.account_number IS DISTINCT FROM OLD.account_number
       OR NEW.ifsc IS DISTINCT FROM OLD.ifsc
       OR NEW.branch_name IS DISTINCT FROM OLD.branch_name
       OR NEW.account_type IS DISTINCT FROM OLD.account_type
       OR NEW.bank_id IS DISTINCT FROM OLD.bank_id
       OR NEW.is_primary IS DISTINCT FROM OLD.is_primary
       OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Account details can only be changed by an administrator';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;