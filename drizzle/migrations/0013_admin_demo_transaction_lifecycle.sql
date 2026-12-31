CREATE EXTENSION IF NOT EXISTS pg_cron;

ALTER TABLE public.transactions
  ADD COLUMN demo_created_at timestamptz,
  ADD COLUMN demo_finalize_at timestamptz,
  ADD COLUMN demo_final_outcome text,
  ADD COLUMN demo_finalized_at timestamptz,
  ADD COLUMN demo_review_required boolean NOT NULL DEFAULT false;

ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_demo_final_outcome_check
  CHECK (demo_final_outcome IS NULL OR demo_final_outcome IN ('success', 'failed'));

COMMENT ON COLUMN public.transactions.demo_created_at IS 'Actual database insertion time for Admin-created demo rows; independent of the displayed transaction timestamp.';
COMMENT ON COLUMN public.transactions.demo_finalize_at IS 'Persisted due time, 1–5 hours after actual demo-row creation.';
COMMENT ON COLUMN public.transactions.demo_final_outcome IS 'Saved simulated terminal outcome for a managed demo row; never a bank confirmation.';
COMMENT ON COLUMN public.transactions.demo_finalized_at IS 'Actual time a managed demo row was finalized or explicitly resolved by Admin.';
COMMENT ON COLUMN public.transactions.demo_review_required IS 'Legacy pending/processing demo row lacks enough saved lifecycle data and needs Admin review.';

UPDATE public.transactions
SET demo_review_required = true
WHERE sender_account_id IS NULL
  AND status IN ('pending', 'processing')
  AND demo_created_at IS NULL
  AND demo_finalize_at IS NULL
  AND demo_final_outcome IS NULL
  AND demo_finalized_at IS NULL;

CREATE INDEX transactions_demo_finalize_idx
  ON public.transactions (demo_finalize_at, id)
  WHERE demo_created_at IS NOT NULL
    AND demo_finalized_at IS NULL
    AND status IN ('pending', 'processing')
    AND demo_final_outcome IN ('success', 'failed');

CREATE OR REPLACE FUNCTION public.guard_demo_transaction_lifecycle()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_service_role boolean := COALESCE(auth.role(), '') = 'service_role';
  v_lifecycle_worker boolean := COALESCE(current_setting('app.demo_lifecycle_worker', true), '') = 'on';
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.sender_account_id IS NULL AND v_service_role THEN
      NEW.demo_created_at := clock_timestamp();
      NEW.demo_review_required := false;
      IF NEW.status IN ('pending', 'processing') THEN
        IF NEW.demo_final_outcome IS NULL THEN
          NEW.demo_final_outcome := CASE WHEN random() < (7.0 / 9.0) THEN 'success' ELSE 'failed' END;
        END IF;
        NEW.demo_finalize_at := NEW.demo_created_at + make_interval(hours => (1 + floor(random() * 5))::integer);
        NEW.demo_finalized_at := NULL;
      ELSIF NEW.status IN ('success', 'failed') THEN
        NEW.demo_final_outcome := NEW.status;
        NEW.demo_finalize_at := NULL;
        NEW.demo_finalized_at := NEW.demo_created_at;
      ELSE
        NEW.demo_finalize_at := NULL;
        NEW.demo_finalized_at := NULL;
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.sender_account_id IS NULL THEN
    IF NOT v_service_role AND NOT v_lifecycle_worker AND (
      NEW.status IS DISTINCT FROM OLD.status
      OR NEW.demo_created_at IS DISTINCT FROM OLD.demo_created_at
      OR NEW.demo_finalize_at IS DISTINCT FROM OLD.demo_finalize_at
      OR NEW.demo_final_outcome IS DISTINCT FROM OLD.demo_final_outcome
      OR NEW.demo_finalized_at IS DISTINCT FROM OLD.demo_finalized_at
      OR NEW.demo_review_required IS DISTINCT FROM OLD.demo_review_required
    ) THEN
      RAISE EXCEPTION 'Only an authorized Admin or the scheduled lifecycle can change a demo status or lifecycle field.';
    END IF;

    IF (v_service_role OR v_lifecycle_worker)
      AND NEW.status IN ('success', 'failed')
      AND NEW.status IS DISTINCT FROM OLD.status THEN
      NEW.demo_final_outcome := NEW.status;
      NEW.demo_finalized_at := COALESCE(NEW.demo_finalized_at, clock_timestamp());
      NEW.demo_review_required := false;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_demo_transaction_lifecycle() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER transactions_guard_demo_lifecycle
BEFORE INSERT OR UPDATE ON public.transactions
FOR EACH ROW
EXECUTE FUNCTION public.guard_demo_transaction_lifecycle();

CREATE OR REPLACE FUNCTION public.finalize_due_demo_transactions()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_finalized integer;
BEGIN
  PERFORM set_config('app.demo_lifecycle_worker', 'on', true);

  WITH due_rows AS (
    SELECT id
    FROM public.transactions
    WHERE sender_account_id IS NULL
      AND demo_created_at IS NOT NULL
      AND demo_finalize_at <= clock_timestamp()
      AND demo_finalized_at IS NULL
      AND demo_final_outcome IN ('success', 'failed')
      AND status IN ('pending', 'processing')
    ORDER BY demo_finalize_at, id
    FOR UPDATE SKIP LOCKED
    LIMIT 500
  )
  UPDATE public.transactions AS txn
  SET status = txn.demo_final_outcome,
      demo_finalized_at = clock_timestamp(),
      demo_review_required = false
  FROM due_rows
  WHERE txn.id = due_rows.id;

  GET DIAGNOSTICS v_finalized = ROW_COUNT;
  RETURN v_finalized;
END;
$$;

REVOKE ALL ON FUNCTION public.finalize_due_demo_transactions() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_due_demo_transactions() TO service_role;