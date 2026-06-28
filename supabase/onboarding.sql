-- Worker Shift — Company onboarding & staff invites
-- Run this in SQL Editor AFTER or AFTER schema if upgrading an existing project.
-- For brand-new projects, prefer the updated schema.sql which already includes this.

-- =============================================================================
-- Staff invites (admins onboard staff; staff set password on first login)
-- =============================================================================

CREATE TABLE IF NOT EXISTS staff_invites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  employee_id TEXT NOT NULL,
  department TEXT,
  position TEXT,
  phone TEXT,
  hourly_rate DECIMAL(10,2),
  skills TEXT[] DEFAULT '{}',
  invite_code TEXT NOT NULL,
  invited_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  claimed_at TIMESTAMPTZ,
  claimed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (company_id, employee_id),
  UNIQUE (company_id, email)
);

CREATE INDEX IF NOT EXISTS idx_staff_invites_company ON staff_invites(company_id);
CREATE INDEX IF NOT EXISTS idx_staff_invites_code ON staff_invites(employee_id, invite_code);

ALTER TABLE staff_invites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage staff invites" ON staff_invites;
CREATE POLICY "Admins manage staff invites" ON staff_invites FOR ALL
  USING (
    company_id = public.get_my_company_id()
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
    )
  )
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
    )
  );

-- Company create / update for admins
DROP POLICY IF EXISTS "Authenticated users can create companies" ON companies;
CREATE POLICY "Authenticated users can create companies" ON companies FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Admins update own company" ON companies;
CREATE POLICY "Admins update own company" ON companies FOR UPDATE
  USING (
    id IN (
      SELECT company_id FROM profiles
      WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
    )
  );

-- Admins can see all profiles in company (already partly covered)
DROP POLICY IF EXISTS "Admins insert company profiles" ON profiles;
-- Profiles are created via auth trigger; admins don't insert profiles directly

-- =============================================================================
-- Validate invite (no auth required) — used on staff first-login screen
-- =============================================================================

CREATE OR REPLACE FUNCTION validate_staff_invite(p_employee_id TEXT, p_invite_code TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invite staff_invites%ROWTYPE;
  v_company companies%ROWTYPE;
BEGIN
  SELECT * INTO v_invite
  FROM staff_invites
  WHERE UPPER(employee_id) = UPPER(TRIM(p_employee_id))
    AND UPPER(invite_code) = UPPER(TRIM(p_invite_code))
    AND claimed_at IS NULL
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid staff ID or invite code';
  END IF;

  SELECT * INTO v_company FROM companies WHERE id = v_invite.company_id;

  RETURN json_build_object(
    'invite_id', v_invite.id,
    'email', v_invite.email,
    'full_name', v_invite.full_name,
    'employee_id', v_invite.employee_id,
    'department', v_invite.department,
    'position', v_invite.position,
    'company_id', v_invite.company_id,
    'company_name', v_company.name
  );
END;
$$;

GRANT EXECUTE ON FUNCTION validate_staff_invite(TEXT, TEXT) TO anon, authenticated;

-- =============================================================================
-- Claim invite after staff creates their auth account
-- =============================================================================

CREATE OR REPLACE FUNCTION claim_staff_invite(p_employee_id TEXT, p_invite_code TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invite staff_invites%ROWTYPE;
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_invite
  FROM staff_invites
  WHERE UPPER(employee_id) = UPPER(TRIM(p_employee_id))
    AND UPPER(invite_code) = UPPER(TRIM(p_invite_code))
    AND claimed_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or already used invite';
  END IF;

  UPDATE profiles SET
    company_id = v_invite.company_id,
    email = v_invite.email,
    full_name = v_invite.full_name,
    role = 'staff',
    department = v_invite.department,
    position = v_invite.position,
    phone = v_invite.phone,
    employee_id = v_invite.employee_id,
    hourly_rate = v_invite.hourly_rate,
    skills = COALESCE(v_invite.skills, '{}'),
    is_active = true,
    hire_date = COALESCE(hire_date, CURRENT_DATE),
    updated_at = NOW()
  WHERE id = v_uid;

  UPDATE staff_invites SET
    claimed_at = NOW(),
    claimed_by = v_uid
  WHERE id = v_invite.id;

  RETURN json_build_object('ok', true, 'company_id', v_invite.company_id);
END;
$$;

GRANT EXECUTE ON FUNCTION claim_staff_invite(TEXT, TEXT) TO authenticated;

-- =============================================================================
-- Create company + attach current user as admin (post manager signup)
-- =============================================================================

CREATE OR REPLACE FUNCTION create_company_for_admin(
  p_name TEXT,
  p_industry TEXT DEFAULT NULL,
  p_address TEXT DEFAULT NULL,
  p_phone TEXT DEFAULT NULL,
  p_email TEXT DEFAULT NULL,
  p_timezone TEXT DEFAULT 'UTC'
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_company companies%ROWTYPE;
  v_profile profiles%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_profile FROM profiles WHERE id = v_uid;
  IF v_profile.company_id IS NOT NULL THEN
    RAISE EXCEPTION 'You already belong to a company';
  END IF;

  INSERT INTO companies (name, industry, address, phone, email, timezone)
  VALUES (
    TRIM(p_name),
    NULLIF(TRIM(p_industry), ''),
    NULLIF(TRIM(p_address), ''),
    NULLIF(TRIM(p_phone), ''),
    NULLIF(TRIM(p_email), ''),
    COALESCE(NULLIF(TRIM(p_timezone), ''), 'UTC')
  )
  RETURNING * INTO v_company;

  UPDATE profiles SET
    company_id = v_company.id,
    role = 'admin',
    department = COALESCE(department, 'Operations'),
    position = COALESCE(position, 'Administrator'),
    is_active = true,
    updated_at = NOW()
  WHERE id = v_uid;

  RETURN json_build_object(
    'company_id', v_company.id,
    'company_name', v_company.name
  );
END;
$$;

GRANT EXECUTE ON FUNCTION create_company_for_admin(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- Update auth trigger to respect signup metadata role + create company for admins
-- IMPORTANT: SET search_path = public so auth.users trigger can resolve user_role / tables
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
