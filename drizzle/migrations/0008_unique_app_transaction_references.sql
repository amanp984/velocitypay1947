CREATE SEQUENCE public.transactions_app_reference_seq AS bigint;

ALTER TABLE public.transactions
  ADD COLUMN app_reference text;

ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_app_reference_key UNIQUE (app_reference);

CREATE OR REPLACE FUNCTION public.assign_transaction_app_reference()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  NEW.app_reference := 'APP' || lpad(upper(to_hex(nextval('public.transactions_app_reference_seq'))), 16, '0');
  NEW.transaction_id := NEW.app_reference;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.assign_transaction_app_reference() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER transactions_assign_app_reference
BEFORE INSERT ON public.transactions
FOR EACH ROW
EXECUTE FUNCTION public.assign_transaction_app_reference();