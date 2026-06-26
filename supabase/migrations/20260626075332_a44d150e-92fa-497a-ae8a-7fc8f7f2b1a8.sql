-- ACCOUNTS
DROP POLICY IF EXISTS "accounts select demo" ON public.accounts;
DROP POLICY IF EXISTS "accounts insert demo" ON public.accounts;
DROP POLICY IF EXISTS "accounts update demo" ON public.accounts;
DROP POLICY IF EXISTS "accounts delete demo" ON public.accounts;
DROP POLICY IF EXISTS "accounts open demo" ON public.accounts;

CREATE POLICY "accounts owner select" ON public.accounts
  FOR SELECT TO authenticated USING (owner_id = (auth.uid())::text);
CREATE POLICY "accounts owner insert" ON public.accounts
  FOR INSERT TO authenticated WITH CHECK (owner_id = (auth.uid())::text);
CREATE POLICY "accounts owner update" ON public.accounts
  FOR UPDATE TO authenticated USING (owner_id = (auth.uid())::text) WITH CHECK (owner_id = (auth.uid())::text);
CREATE POLICY "accounts owner delete" ON public.accounts
  FOR DELETE TO authenticated USING (owner_id = (auth.uid())::text);

-- BENEFICIARIES
DROP POLICY IF EXISTS "beneficiaries select demo" ON public.beneficiaries;
DROP POLICY IF EXISTS "beneficiaries insert demo" ON public.beneficiaries;
DROP POLICY IF EXISTS "beneficiaries update demo" ON public.beneficiaries;
DROP POLICY IF EXISTS "beneficiaries delete demo" ON public.beneficiaries;
DROP POLICY IF EXISTS "beneficiaries open demo" ON public.beneficiaries;

CREATE POLICY "beneficiaries owner select" ON public.beneficiaries
  FOR SELECT TO authenticated USING (owner_id = (auth.uid())::text);
CREATE POLICY "beneficiaries owner insert" ON public.beneficiaries
  FOR INSERT TO authenticated WITH CHECK (owner_id = (auth.uid())::text);
CREATE POLICY "beneficiaries owner update" ON public.beneficiaries
  FOR UPDATE TO authenticated USING (owner_id = (auth.uid())::text) WITH CHECK (owner_id = (auth.uid())::text);
CREATE POLICY "beneficiaries owner delete" ON public.beneficiaries
  FOR DELETE TO authenticated USING (owner_id = (auth.uid())::text);

-- TRANSACTIONS
DROP POLICY IF EXISTS "transactions select demo" ON public.transactions;
DROP POLICY IF EXISTS "transactions insert demo" ON public.transactions;
DROP POLICY IF EXISTS "transactions update demo" ON public.transactions;
DROP POLICY IF EXISTS "transactions delete demo" ON public.transactions;
DROP POLICY IF EXISTS "transactions open demo" ON public.transactions;

CREATE POLICY "transactions owner select" ON public.transactions
  FOR SELECT TO authenticated USING (owner_id = (auth.uid())::text);
CREATE POLICY "transactions owner insert" ON public.transactions
  FOR INSERT TO authenticated WITH CHECK (owner_id = (auth.uid())::text);
CREATE POLICY "transactions owner update" ON public.transactions
  FOR UPDATE TO authenticated USING (owner_id = (auth.uid())::text) WITH CHECK (owner_id = (auth.uid())::text);
CREATE POLICY "transactions owner delete" ON public.transactions
  FOR DELETE TO authenticated USING (owner_id = (auth.uid())::text);