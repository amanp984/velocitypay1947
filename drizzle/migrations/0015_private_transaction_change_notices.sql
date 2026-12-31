CREATE POLICY "owners receive private transaction change notices"
ON realtime.messages
FOR SELECT
TO authenticated
USING (realtime.topic() = ('transactions:' || (SELECT auth.uid()::text)));

CREATE OR REPLACE FUNCTION public.broadcast_transaction_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner_id text;
BEGIN
  IF pg_catalog.current_setting('app.sync', true) = 'on' THEN
    RETURN NULL;
  END IF;

  FOR v_owner_id IN
    SELECT DISTINCT new_rows.owner_id
    FROM new_rows
    WHERE new_rows.owner_id IS NOT NULL
  LOOP
    PERFORM realtime.send(
      pg_catalog.jsonb_build_object('kind', 'transactions.changed'),
      'transactions.changed',
      'transactions:' || v_owner_id,
      true
    );
  END LOOP;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.broadcast_transaction_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner_id text;
BEGIN
  IF pg_catalog.current_setting('app.sync', true) = 'on' THEN
    RETURN NULL;
  END IF;

  FOR v_owner_id IN
    SELECT DISTINCT changed_rows.owner_id
    FROM (
      SELECT owner_id FROM old_rows
      UNION ALL
      SELECT owner_id FROM new_rows
    ) AS changed_rows
    WHERE changed_rows.owner_id IS NOT NULL
  LOOP
    PERFORM realtime.send(
      pg_catalog.jsonb_build_object('kind', 'transactions.changed'),
      'transactions.changed',
      'transactions:' || v_owner_id,
      true
    );
  END LOOP;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.broadcast_transaction_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner_id text;
BEGIN
  IF pg_catalog.current_setting('app.sync', true) = 'on' THEN
    RETURN NULL;
  END IF;

  FOR v_owner_id IN
    SELECT DISTINCT old_rows.owner_id
    FROM old_rows
    WHERE old_rows.owner_id IS NOT NULL
  LOOP
    PERFORM realtime.send(
      pg_catalog.jsonb_build_object('kind', 'transactions.changed'),
      'transactions.changed',
      'transactions:' || v_owner_id,
      true
    );
  END LOOP;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.broadcast_transaction_insert() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.broadcast_transaction_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.broadcast_transaction_delete() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER transactions_broadcast_insert
AFTER INSERT ON public.transactions
REFERENCING NEW TABLE AS new_rows
FOR EACH STATEMENT
EXECUTE FUNCTION public.broadcast_transaction_insert();

CREATE TRIGGER transactions_broadcast_update
AFTER UPDATE ON public.transactions
REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
FOR EACH STATEMENT
EXECUTE FUNCTION public.broadcast_transaction_update();

CREATE TRIGGER transactions_broadcast_delete
AFTER DELETE ON public.transactions
REFERENCING OLD TABLE AS old_rows
FOR EACH STATEMENT
EXECUTE FUNCTION public.broadcast_transaction_delete();