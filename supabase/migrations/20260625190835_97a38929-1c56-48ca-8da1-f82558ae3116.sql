
-- 1) Switch process_payment from SECURITY DEFINER to SECURITY INVOKER.
-- The underlying tables already allow the demo's anon access, so the function
-- continues to work without elevated privileges.
ALTER FUNCTION public.process_payment(
  text, uuid, uuid, text, text, text, text, text, numeric, text
) SECURITY INVOKER;

-- 2) Replace permissive USING(true)/WITH CHECK(true) ALL policies with per-action
-- policies. SELECT remains open (demo); writes must carry a non-null owner_id.

-- accounts
DROP POLICY IF EXISTS "accounts open demo" ON public.accounts;
CREATE POLICY "accounts select demo" ON public.accounts FOR SELECT USING (true);
CREATE POLICY "accounts insert demo" ON public.accounts FOR INSERT WITH CHECK (owner_id IS NOT NULL AND length(owner_id) > 0);
CREATE POLICY "accounts update demo" ON public.accounts FOR UPDATE USING (owner_id IS NOT NULL) WITH CHECK (owner_id IS NOT NULL AND length(owner_id) > 0);
CREATE POLICY "accounts delete demo" ON public.accounts FOR DELETE USING (owner_id IS NOT NULL);

-- beneficiaries
DROP POLICY IF EXISTS "beneficiaries open demo" ON public.beneficiaries;
CREATE POLICY "beneficiaries select demo" ON public.beneficiaries FOR SELECT USING (true);
CREATE POLICY "beneficiaries insert demo" ON public.beneficiaries FOR INSERT WITH CHECK (owner_id IS NOT NULL AND length(owner_id) > 0);
CREATE POLICY "beneficiaries update demo" ON public.beneficiaries FOR UPDATE USING (owner_id IS NOT NULL) WITH CHECK (owner_id IS NOT NULL AND length(owner_id) > 0);
CREATE POLICY "beneficiaries delete demo" ON public.beneficiaries FOR DELETE USING (owner_id IS NOT NULL);

-- transactions
DROP POLICY IF EXISTS "transactions open demo" ON public.transactions;
CREATE POLICY "transactions select demo" ON public.transactions FOR SELECT USING (true);
CREATE POLICY "transactions insert demo" ON public.transactions FOR INSERT WITH CHECK (owner_id IS NOT NULL AND length(owner_id) > 0);
CREATE POLICY "transactions update demo" ON public.transactions FOR UPDATE USING (owner_id IS NOT NULL) WITH CHECK (owner_id IS NOT NULL AND length(owner_id) > 0);
CREATE POLICY "transactions delete demo" ON public.transactions FOR DELETE USING (owner_id IS NOT NULL);
