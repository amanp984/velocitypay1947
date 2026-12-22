CREATE OR REPLACE FUNCTION public.assign_transaction_app_reference()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.app_reference := 'APP' || lpad(upper(to_hex(nextval('public.transactions_app_reference_seq'))), 16, '0');
    NEW.transaction_id := NEW.app_reference;
  ELSE
    NEW.app_reference := OLD.app_reference;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER transactions_preserve_app_reference
BEFORE UPDATE ON public.transactions
FOR EACH ROW
EXECUTE FUNCTION public.assign_transaction_app_reference();