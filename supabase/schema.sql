-- Worker Shift Database Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enums
CREATE TYPE user_role AS ENUM ('admin', 'staff', 'super_admin');
CREATE TYPE shift_status AS ENUM ('scheduled', 'in_progress', 'completed', 'cancelled', 'no_show');
CREATE TYPE job_status AS ENUM ('pending', 'in_progress', 'completed', 'skipped');
CREATE TYPE attendance_status AS ENUM ('clocked_in', 'clocked_out', 'on_break', 'late', 'absent');
CREATE TYPE request_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE notification_type AS ENUM ('shift_assigned', 'shift_reminder', 'shift_swap', 'time_off', 'performance', 'system', 'job_assigned', 'task_verification');

-- Companies
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  logo_url TEXT,
  industry TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  timezone TEXT DEFAULT 'UTC',
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Profiles (extends Supabase auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  role user_role NOT NULL DEFAULT 'staff',
  phone TEXT,
  department TEXT,
  position TEXT,
  employee_id TEXT,
  hourly_rate DECIMAL(10,2),
  skills TEXT[] DEFAULT '{}',
  availability JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  hire_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Departments
CREATE TABLE departments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  manager_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Shift Templates
CREATE TABLE shift_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  break_duration INTEGER DEFAULT 30,
  color TEXT DEFAULT '#4A9EFF',
  days_of_week INTEGER[] DEFAULT '{1,2,3,4,5}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Shifts
CREATE TABLE shifts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  template_id UUID REFERENCES shift_templates(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  break_duration INTEGER DEFAULT 30,
  max_staff INTEGER DEFAULT 10,
  min_staff INTEGER DEFAULT 1,
  status shift_status DEFAULT 'scheduled',
  location TEXT,
  notes TEXT,
  color TEXT DEFAULT '#4A9EFF',
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Shift Assignments
CREATE TABLE shift_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shift_id UUID NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status shift_status DEFAULT 'scheduled',
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  assigned_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  notes TEXT,
  UNIQUE(shift_id, staff_id)
);

-- Jobs (tasks within a shift)
CREATE TABLE jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT,
  estimated_duration INTEGER,
  priority INTEGER DEFAULT 1,
  required_skills TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Job Assignments (jobs assigned to staff during shifts)
CREATE TABLE job_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  shift_assignment_id UUID NOT NULL REFERENCES shift_assignments(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status job_status DEFAULT 'pending',
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  quality_score DECIMAL(3,2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Attendance Records
CREATE TABLE attendance_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shift_assignment_id UUID NOT NULL REFERENCES shift_assignments(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  clock_in TIMESTAMPTZ,
  clock_out TIMESTAMPTZ,
  break_start TIMESTAMPTZ,
  break_end TIMESTAMPTZ,
  status attendance_status DEFAULT 'clocked_in',
  location_lat DECIMAL(10,8),
  location_lng DECIMAL(11,8),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Performance Metrics
CREATE TABLE performance_metrics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  staff_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  shift_assignment_id UUID REFERENCES shift_assignments(id) ON DELETE SET NULL,
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  punctuality_score DECIMAL(3,2),
  task_completion_rate DECIMAL(3,2),
  quality_score DECIMAL(3,2),
  efficiency_score DECIMAL(3,2),
  overall_score DECIMAL(3,2),
  jobs_completed INTEGER DEFAULT 0,
  jobs_total INTEGER DEFAULT 0,
  hours_worked DECIMAL(5,2),
  ai_analysis TEXT,
  ai_recommendations TEXT[],
  period_start DATE,
  period_end DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Time Off Requests
CREATE TABLE time_off_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  staff_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT,
  status request_status DEFAULT 'pending',
  reviewed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Shift Swap Requests
CREATE TABLE shift_swap_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  requester_assignment_id UUID NOT NULL REFERENCES shift_assignments(id) ON DELETE CASCADE,
  target_staff_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status request_status DEFAULT 'pending',
  reason TEXT,
  reviewed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- AI Schedule Recommendations
CREATE TABLE schedule_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  recommendations JSONB NOT NULL,
  applied BOOLEAN DEFAULT FALSE,
  created_by_ai BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_profiles_company ON profiles(company_id);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_shifts_company ON shifts(company_id);
CREATE INDEX idx_shifts_start ON shifts(start_time);
CREATE INDEX idx_shift_assignments_staff ON shift_assignments(staff_id);
CREATE INDEX idx_shift_assignments_shift ON shift_assignments(shift_id);
CREATE INDEX idx_job_assignments_staff ON job_assignments(staff_id);
CREATE INDEX idx_attendance_staff ON attendance_records(staff_id);
CREATE INDEX idx_performance_staff ON performance_metrics(staff_id);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);

-- Row Level Security
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE shift_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Company members view shift templates" ON shift_templates FOR SELECT
  USING (company_id = public.get_my_company_id());

CREATE POLICY "Admins manage shift templates" ON shift_templates FOR ALL
  USING (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  )
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  );
ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE shift_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE performance_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_off_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE shift_swap_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule_recommendations ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Helpers avoid recursive RLS (policies querying profiles from profiles/companies)
CREATE OR REPLACE FUNCTION public.get_my_company_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT company_id FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.get_my_company_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_company_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO authenticated;

CREATE POLICY "Company members can view company profiles" ON profiles FOR SELECT
  USING (
    company_id IS NOT NULL
    AND company_id = public.get_my_company_id()
  );

CREATE POLICY "Company members view company" ON companies FOR SELECT
  USING (id = public.get_my_company_id());

CREATE POLICY "Admins update own company" ON companies FOR UPDATE
  USING (
    id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin')
  )
  WITH CHECK (
    id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin')
  );

CREATE OR REPLACE FUNCTION public.is_company_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
      AND company_id IS NOT NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.shift_belongs_to_my_company(p_shift_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.shifts
    WHERE id = p_shift_id AND company_id = public.get_my_company_id()
  );
$$;

REVOKE ALL ON FUNCTION public.is_company_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.shift_belongs_to_my_company(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_company_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.shift_belongs_to_my_company(uuid) TO authenticated;

CREATE POLICY "Company members view shifts" ON shifts FOR SELECT
  USING (company_id = public.get_my_company_id());

CREATE POLICY "Admins write company shifts" ON shifts FOR INSERT
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  );

CREATE POLICY "Admins update company shifts" ON shifts FOR UPDATE
  USING (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  )
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  );

CREATE POLICY "Admins delete company shifts" ON shifts FOR DELETE
  USING (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  );

CREATE POLICY "Users view own assignments" ON shift_assignments FOR SELECT
  USING (
    staff_id = auth.uid()
    OR (
      public.is_company_admin()
      AND public.shift_belongs_to_my_company(shift_id)
    )
  );

CREATE POLICY "Admins manage assignments" ON shift_assignments FOR ALL
  USING (
    public.is_company_admin()
    AND public.shift_belongs_to_my_company(shift_id)
  )
  WITH CHECK (
    public.is_company_admin()
    AND public.shift_belongs_to_my_company(shift_id)
  );

CREATE POLICY "Users view own notifications" ON notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users update own notifications" ON notifications FOR UPDATE USING (user_id = auth.uid());

-- Jobs
CREATE POLICY "Company members view jobs" ON jobs FOR SELECT
  USING (company_id = public.get_my_company_id());

CREATE POLICY "Admins manage jobs" ON jobs FOR ALL
  USING (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  )
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  );

-- Job assignments (staff + admin)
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

CREATE POLICY "View job assignments in company" ON job_assignments FOR SELECT
  USING (
    staff_id = auth.uid()
    OR (
      public.is_company_admin()
      AND public.job_assignment_in_my_company(shift_assignment_id)
    )
  );

CREATE POLICY "Admins insert job assignments" ON job_assignments FOR INSERT
  WITH CHECK (
    public.is_company_admin()
    AND public.job_assignment_in_my_company(shift_assignment_id)
  );

CREATE POLICY "Admins delete job assignments" ON job_assignments FOR DELETE
  USING (
    public.is_company_admin()
    AND public.job_assignment_in_my_company(shift_assignment_id)
  );

CREATE POLICY "Staff update own job assignments" ON job_assignments FOR UPDATE
  USING (staff_id = auth.uid())
  WITH CHECK (staff_id = auth.uid());

CREATE POLICY "Admins update job assignments" ON job_assignments FOR UPDATE
  USING (
    public.is_company_admin()
    AND public.job_assignment_in_my_company(shift_assignment_id)
  )
  WITH CHECK (
    public.is_company_admin()
    AND public.job_assignment_in_my_company(shift_assignment_id)
  );

CREATE POLICY "Staff view own attendance" ON attendance_records FOR SELECT
  USING (staff_id = auth.uid() OR public.is_company_admin());
CREATE POLICY "Staff insert own attendance" ON attendance_records FOR INSERT
  WITH CHECK (staff_id = auth.uid());
CREATE POLICY "Staff update own attendance" ON attendance_records FOR UPDATE
  USING (staff_id = auth.uid())
  WITH CHECK (staff_id = auth.uid());

CREATE POLICY "Staff update own shift assignments" ON shift_assignments FOR UPDATE
  USING (staff_id = auth.uid())
  WITH CHECK (staff_id = auth.uid());

CREATE POLICY "Admins view company performance" ON performance_metrics FOR SELECT
  USING (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  );

CREATE POLICY "Admins insert company performance" ON performance_metrics FOR INSERT
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.is_company_admin()
  );

CREATE POLICY "Staff view own performance" ON performance_metrics FOR SELECT
  USING (staff_id = auth.uid());

-- Functions
-- IMPORTANT: SET search_path = public so auth.users trigger can resolve enums/tables
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.user_role;
  v_name TEXT;
  v_company_id UUID;
  v_company_name TEXT;
BEGIN
  v_name := COALESCE(NEW.raw_user_meta_data->>'full_name', 'New User');
  BEGIN
    v_role := COALESCE((NEW.raw_user_meta_data->>'role')::public.user_role, 'staff'::public.user_role);
  EXCEPTION WHEN OTHERS THEN
    v_role := 'staff'::public.user_role;
  END;

  v_company_name := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'pending_company_name', '')), '');

  IF v_role = 'admin'::public.user_role AND v_company_name IS NOT NULL THEN
    INSERT INTO public.companies (name, industry, address, phone, email, timezone)
    VALUES (
      v_company_name,
      NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'pending_company_industry', '')), ''),
      NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'pending_company_address', '')), ''),
      NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'pending_company_phone', '')), ''),
      NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'pending_company_email', NEW.email)), ''),
      COALESCE(NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'pending_company_timezone', '')), ''), 'UTC')
    )
    RETURNING id INTO v_company_id;
  END IF;

  INSERT INTO public.profiles (id, email, full_name, role, company_id, department, position, is_active)
  VALUES (
    NEW.id,
    NEW.email,
    v_name,
    v_role,
    v_company_id,
    CASE WHEN v_company_id IS NOT NULL THEN 'Operations' ELSE NULL END,
    CASE WHEN v_company_id IS NOT NULL THEN 'Administrator' ELSE NULL END,
    true
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_shifts_updated_at BEFORE UPDATE ON shifts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Notify company admins (task verification, etc.)
CREATE OR REPLACE FUNCTION public.notify_company_admins(
  p_company_id uuid,
  p_type text,
  p_title text,
  p_message text,
  p_data jsonb DEFAULT '{}'::jsonb
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_count integer := 0;
  v_type public.notification_type;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF public.get_my_company_id() IS DISTINCT FROM p_company_id THEN
    RAISE EXCEPTION 'Wrong company';
  END IF;

  BEGIN
    v_type := p_type::public.notification_type;
  EXCEPTION WHEN OTHERS THEN
    v_type := 'system'::public.notification_type;
  END;

  INSERT INTO public.notifications (user_id, company_id, type, title, message, data)
  SELECT p.id, p_company_id, v_type, p_title, p_message, COALESCE(p_data, '{}'::jsonb)
  FROM public.profiles p
  WHERE p.company_id = p_company_id
    AND p.role IN ('admin', 'super_admin')
    AND p.is_active = true;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_company_admins(uuid, text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notify_company_admins(uuid, text, text, text, jsonb) TO authenticated;

-- Auto-notify admins when a task is marked completed
CREATE OR REPLACE FUNCTION public.on_job_assignment_completed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
DECLARE
  v_company_id uuid;
  v_staff_name text;
  v_task_title text;
  v_shift_title text;
  v_type public.notification_type;
  v_payload jsonb;
BEGIN
  IF NEW.status IS DISTINCT FROM 'completed' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status IS NOT DISTINCT FROM 'completed' THEN
    RETURN NEW;
  END IF;

  SELECT j.company_id, j.title
  INTO v_company_id, v_task_title
  FROM public.jobs j
  WHERE j.id = NEW.job_id;

  IF v_company_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT p.full_name INTO v_staff_name
  FROM public.profiles p
  WHERE p.id = NEW.staff_id;

  SELECT s.title INTO v_shift_title
  FROM public.shift_assignments sa
  JOIN public.shifts s ON s.id = sa.shift_id
  WHERE sa.id = NEW.shift_assignment_id;

  BEGIN
    v_type := 'task_verification'::public.notification_type;
  EXCEPTION WHEN OTHERS THEN
    v_type := 'system'::public.notification_type;
  END;

  v_payload := jsonb_build_object(
    'job_assignment_id', NEW.id,
    'staff_id', NEW.staff_id,
    'staff_name', COALESCE(v_staff_name, 'Staff'),
    'task_title', COALESCE(v_task_title, 'Task'),
    'shift_title', v_shift_title,
    'started_at', NEW.started_at,
    'completed_at', NEW.completed_at,
    'claimed_at', COALESCE(NEW.completed_at, NOW()),
    'footage_primary', 'https://pub-12cca1351fa148f9a39e3866e22bef21.r2.dev/raw_footage/footage_20260523_104204_partial.mp4',
    'footage_secondary', 'https://pub-12cca1351fa148f9a39e3866e22bef21.r2.dev/raw_temp/temp_query_20260524_233325.mp4'
  );

  -- Avoid duplicate notifications if client RPC already inserted one for this assignment
  IF EXISTS (
    SELECT 1 FROM public.notifications n
    WHERE n.company_id = v_company_id
      AND n.data->>'job_assignment_id' = NEW.id::text
      AND n.created_at > NOW() - INTERVAL '2 minutes'
  ) THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (user_id, company_id, type, title, message, data)
  SELECT
    p.id,
    v_company_id,
    v_type,
    'Task claimed complete',
    COALESCE(v_staff_name, 'Staff') || ' marked “' || COALESCE(v_task_title, 'Task') || '” as done — review CCTV verification.',
    v_payload
  FROM public.profiles p
  WHERE p.company_id = v_company_id
    AND p.role IN ('admin', 'super_admin')
    AND COALESCE(p.is_active, true) = true;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_job_assignment_completed ON public.job_assignments;
CREATE TRIGGER trg_job_assignment_completed
  AFTER INSERT OR UPDATE OF status ON public.job_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.on_job_assignment_completed();
