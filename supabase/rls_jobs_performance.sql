-- Fix: allow staff + admins to read/write jobs & job_assignments,
-- and admins to read/write performance_metrics.
-- Run this in the Supabase SQL Editor if Insights / shift overview stay empty.

CREATE OR REPLACE FUNCTION public.job_assignment_in_my_company(p_assignment_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.shift_assignments sa
    JOIN public.shifts s ON s.id = sa.shift_id
    WHERE sa.id = p_assignment_id
      AND s.company_id = public.get_my_company_id()
  );
$$;

REVOKE ALL ON FUNCTION public.job_assignment_in_my_company(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.job_assignment_in_my_company(uuid) TO authenticated;

-- Jobs
DROP POLICY IF EXISTS "Company members view jobs" ON jobs;
CREATE POLICY "Company members view jobs" ON jobs FOR SELECT
  USING (company_id = public.get_my_company_id());

DROP POLICY IF EXISTS "Admins manage jobs" ON jobs;
CREATE POLICY "Admins manage jobs" ON jobs FOR ALL
  USING (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  )
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  );

-- Job assignments
DROP POLICY IF EXISTS "View job assignments in company" ON job_assignments;
CREATE POLICY "View job assignments in company" ON job_assignments FOR SELECT
  USING (
    staff_id = auth.uid()
    OR (
      public.is_company_admin()
      AND public.job_assignment_in_my_company(shift_assignment_id)
    )
  );

DROP POLICY IF EXISTS "Admins insert job assignments" ON job_assignments;
CREATE POLICY "Admins insert job assignments" ON job_assignments FOR INSERT
  WITH CHECK (
    public.is_company_admin()
    AND public.job_assignment_in_my_company(shift_assignment_id)
  );

DROP POLICY IF EXISTS "Admins delete job assignments" ON job_assignments;
CREATE POLICY "Admins delete job assignments" ON job_assignments FOR DELETE
  USING (
    public.is_company_admin()
    AND public.job_assignment_in_my_company(shift_assignment_id)
  );

-- Keep existing staff update policy; add admin update too
DROP POLICY IF EXISTS "Admins update job assignments" ON job_assignments;
CREATE POLICY "Admins update job assignments" ON job_assignments FOR UPDATE
  USING (
    public.is_company_admin()
    AND public.job_assignment_in_my_company(shift_assignment_id)
  )
  WITH CHECK (
    public.is_company_admin()
    AND public.job_assignment_in_my_company(shift_assignment_id)
  );

-- Performance metrics
DROP POLICY IF EXISTS "Admins view company performance" ON performance_metrics;
CREATE POLICY "Admins view company performance" ON performance_metrics FOR SELECT
  USING (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  );

DROP POLICY IF EXISTS "Admins insert company performance" ON performance_metrics;
CREATE POLICY "Admins insert company performance" ON performance_metrics FOR INSERT
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  );

DROP POLICY IF EXISTS "Staff view own performance" ON performance_metrics;
CREATE POLICY "Staff view own performance" ON performance_metrics FOR SELECT
  USING (staff_id = auth.uid());
