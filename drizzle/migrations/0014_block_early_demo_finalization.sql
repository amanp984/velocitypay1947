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
      IF NOT v_lifecycle_worker
        AND OLD.demo_created_at IS NOT NULL
        AND OLD.demo_finalized_at IS NULL
        AND OLD.demo_finalize_at IS NOT NULL
        AND OLD.demo_finalize_at > clock_timestamp() THEN
        RAISE EXCEPTION 'A demo transaction cannot be finalized before its saved deadline.';
      END IF;
      NEW.demo_final_outcome := NEW.status;
      NEW.demo_finalized_at := COALESCE(NEW.demo_finalized_at, clock_timestamp());
      NEW.demo_review_required := false;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;