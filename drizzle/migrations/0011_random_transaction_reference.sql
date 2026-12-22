CREATE OR REPLACE FUNCTION public.assign_transaction_app_reference()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_candidate text;
  v_random_bytes bytea;
  v_random_byte integer;
BEGIN
  IF TG_OP = 'INSERT' THEN
    LOOP
      v_candidate := 'T';
      v_random_bytes := extensions.gen_random_bytes(32);

      FOR i IN 0..31 LOOP
        v_random_byte := pg_catalog.get_byte(v_random_bytes, i);
        IF v_random_byte < 250 THEN
          v_candidate := v_candidate || (v_random_byte % 10)::text;
          EXIT WHEN pg_catalog.char_length(v_candidate) = 23;
        END IF;
      END LOOP;

      IF pg_catalog.char_length(v_candidate) <> 23 THEN
        CONTINUE;
      END IF;

      PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(v_candidate, 0)
      );

      EXIT WHEN NOT EXISTS (
        SELECT 1
        FROM public.transactions
        WHERE app_reference = v_candidate
           OR transaction_id = v_candidate
      );
    END LOOP;

    NEW.app_reference := v_candidate;
    NEW.transaction_id := v_candidate;
  ELSE
    NEW.app_reference := OLD.app_reference;
    NEW.transaction_id := OLD.transaction_id;
  END IF;

  RETURN NEW;
END;
$function$;

COMMENT ON COLUMN public.transactions.transaction_id IS
  'DEPRECATED: legacy transaction identifier; app_reference is the canonical customer-visible reference. Retained for older rows and compatibility.';