DROP POLICY "owners receive private transaction change notices" ON realtime.messages;

CREATE POLICY "owners receive private transaction change notices"
ON realtime.messages
FOR SELECT
TO authenticated
USING (realtime.topic() = ('transactions:' || ((SELECT auth.uid())::text)));