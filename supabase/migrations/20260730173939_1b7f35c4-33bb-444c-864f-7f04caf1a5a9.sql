DROP POLICY IF EXISTS "banks insertable by authenticated" ON public.banks;
REVOKE INSERT ON public.banks FROM authenticated;