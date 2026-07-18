-- Shift templates RLS (run in Supabase SQL Editor)

DROP POLICY IF EXISTS "Company members view shift templates" ON shift_templates;
CREATE POLICY "Company members view shift templates" ON shift_templates FOR SELECT
  USING (company_id = public.get_my_company_id());

DROP POLICY IF EXISTS "Admins manage shift templates" ON shift_templates;
CREATE POLICY "Admins manage shift templates" ON shift_templates FOR ALL
  USING (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  )
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  );
