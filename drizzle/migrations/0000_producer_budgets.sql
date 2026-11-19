CREATE TABLE public.producer_budgets (
 user_id uuid PRIMARY KEY,
 snapshot jsonb NOT NULL,
 revision bigint NOT NULL DEFAULT 1,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.producer_budgets TO authenticated;
GRANT ALL ON public.producer_budgets TO service_role;
ALTER TABLE public.producer_budgets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own budget" ON public.producer_budgets FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Create own budget" ON public.producer_budgets FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Update own budget" ON public.producer_budgets FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);