-- Worker Shift — Sample Companies & Seed Data
-- Run AFTER schema.sql in the Supabase SQL Editor
-- Safe to re-run: uses fixed UUIDs and ON CONFLICT / deletes by those IDs

-- =============================================================================
-- 1. Sample companies
-- =============================================================================

INSERT INTO companies (id, name, industry, address, phone, email, timezone, settings)
VALUES
  (
    'a1111111-1111-1111-1111-111111111111',
    'Acme Healthcare Group',
    'Healthcare',
    '123 Medical Center Dr, Boston, MA 02115',
    '+1 (555) 123-4567',
    'admin@acmehealthcare.com',
    'America/New_York',
    '{"demo": true}'::jsonb
  ),
  (
    'a2222222-2222-2222-2222-222222222222',
    'Harbor Hospitality',
    'Hospitality',
    '88 Waterfront Ave, Seattle, WA 98101',
    '+1 (555) 234-5678',
    'ops@harborhospitality.com',
    'America/Los_Angeles',
    '{"demo": true}'::jsonb
  ),
  (
    'a3333333-3333-3333-3333-333333333333',
    'SwiftLogix Logistics',
    'Logistics',
    '4500 Distribution Blvd, Dallas, TX 75201',
    '+1 (555) 345-6789',
    'dispatch@swiftlogix.com',
    'America/Chicago',
    '{"demo": true}'::jsonb
  ),
  (
    'a4444444-4444-4444-4444-444444444444',
    'Northside Retail Co.',
    'Retail',
    '210 Market Street, Chicago, IL 60601',
    '+1 (555) 456-7890',
    'scheduling@northsideretail.com',
    'America/Chicago',
    '{"demo": true}'::jsonb
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  industry = EXCLUDED.industry,
  address = EXCLUDED.address,
  phone = EXCLUDED.phone,
  email = EXCLUDED.email,
  timezone = EXCLUDED.timezone,
  settings = EXCLUDED.settings,
  updated_at = NOW();

-- =============================================================================
-- 2. Departments (Acme Healthcare)
-- =============================================================================

INSERT INTO departments (id, company_id, name, description)
VALUES
  ('b1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'Emergency', 'Emergency department coverage'),
  ('b2222222-2222-2222-2222-222222222222', 'a1111111-1111-1111-1111-111111111111', 'ICU', 'Intensive care unit'),
  ('b3333333-3333-3333-3333-333333333333', 'a1111111-1111-1111-1111-111111111111', 'Surgery', 'Operating room support'),
  ('b4444444-4444-4444-4444-444444444444', 'a1111111-1111-1111-1111-111111111111', 'Pediatrics', 'Pediatric ward care'),
  ('b5555555-5555-5555-5555-555555555555', 'a1111111-1111-1111-1111-111111111111', 'Operations', 'Scheduling and administration')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description;

-- Harbor Hospitality departments
INSERT INTO departments (id, company_id, name, description)
VALUES
  ('b6666666-6666-6666-6666-666666666666', 'a2222222-2222-2222-2222-222222222222', 'Front Desk', 'Guest check-in and concierge'),
  ('b7777777-7777-7777-7777-777777777777', 'a2222222-2222-2222-2222-222222222222', 'Housekeeping', 'Room turnovers and cleaning'),
  ('b8888888-8888-8888-8888-888888888888', 'a2222222-2222-2222-2222-222222222222', 'Food & Beverage', 'Restaurant and room service')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description;

-- =============================================================================
-- 3. Shift templates (Acme)
-- =============================================================================

INSERT INTO shift_templates (id, company_id, name, start_time, end_time, break_duration, color, days_of_week)
VALUES
  ('c1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'Morning Clinical', '07:00', '15:00', 30, '#4A9EFF', '{1,2,3,4,5}'),
  ('c2222222-2222-2222-2222-222222222222', 'a1111111-1111-1111-1111-111111111111', 'Evening Clinical', '15:00', '23:00', 30, '#5856D6', '{1,2,3,4,5}'),
  ('c3333333-3333-3333-3333-333333333333', 'a1111111-1111-1111-1111-111111111111', 'Night ICU', '19:00', '07:00', 45, '#34C759', '{0,1,2,3,4,5,6}')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  start_time = EXCLUDED.start_time,
  end_time = EXCLUDED.end_time,
  color = EXCLUDED.color;

-- =============================================================================
-- 4. Jobs / tasks (Acme)
-- =============================================================================

INSERT INTO jobs (id, company_id, title, description, category, estimated_duration, priority, required_skills, is_active)
VALUES
  ('d1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'Patient Triage Assessment', 'Assess and prioritize incoming patients', 'Clinical', 15, 1, '{Triage,Patient Care}', true),
  ('d2222222-2222-2222-2222-222222222222', 'a1111111-1111-1111-1111-111111111111', 'IV Line Setup', 'Establish IV access for patients', 'Clinical', 20, 2, '{IV Therapy}', true),
  ('d3333333-3333-3333-3333-333333333333', 'a1111111-1111-1111-1111-111111111111', 'Medication Administration', 'Administer prescribed medications', 'Clinical', 10, 1, '{Patient Care}', true),
  ('d4444444-4444-4444-4444-444444444444', 'a1111111-1111-1111-1111-111111111111', 'Equipment Sterilization', 'Sterilize surgical instruments', 'Support', 30, 2, '{Sterile Technique}', true),
  ('d5555555-5555-5555-5555-555555555555', 'a1111111-1111-1111-1111-111111111111', 'Patient Vitals Monitoring', 'Monitor and record patient vital signs', 'Clinical', 10, 1, '{Patient Assessment}', true),
  ('d6666666-6666-6666-6666-666666666666', 'a1111111-1111-1111-1111-111111111111', 'Ward Rounds Documentation', 'Document patient status during rounds', 'Administrative', 25, 3, '{Patient Care}', true)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active;

-- =============================================================================
-- 5. Sample shifts (Acme) — relative to today so they stay useful
-- =============================================================================

DELETE FROM shifts
WHERE id IN (
  'e1111111-1111-1111-1111-111111111111',
  'e2222222-2222-2222-2222-222222222222',
  'e3333333-3333-3333-3333-333333333333',
  'e4444444-4444-4444-4444-444444444444',
  'e5555555-5555-5555-5555-555555555555'
);

INSERT INTO shifts (
  id, company_id, template_id, title, description, department_id,
  start_time, end_time, break_duration, max_staff, min_staff,
  status, location, color
)
VALUES
  (
    'e1111111-1111-1111-1111-111111111111',
    'a1111111-1111-1111-1111-111111111111',
    'c1111111-1111-1111-1111-111111111111',
    'Morning Emergency Shift',
    'Emergency department morning coverage',
    'b1111111-1111-1111-1111-111111111111',
    date_trunc('day', NOW()) + INTERVAL '7 hours',
    date_trunc('day', NOW()) + INTERVAL '15 hours',
    30, 5, 3, 'in_progress',
    'Emergency Wing - Floor 1',
    '#4A9EFF'
  ),
  (
    'e2222222-2222-2222-2222-222222222222',
    'a1111111-1111-1111-1111-111111111111',
    'c3333333-3333-3333-3333-333333333333',
    'ICU Night Shift',
    'Intensive care unit overnight monitoring',
    'b2222222-2222-2222-2222-222222222222',
    date_trunc('day', NOW()) + INTERVAL '19 hours',
    date_trunc('day', NOW()) + INTERVAL '31 hours',
    45, 4, 2, 'scheduled',
    'ICU - Floor 3',
    '#5856D6'
  ),
  (
    'e3333333-3333-3333-3333-333333333333',
    'a1111111-1111-1111-1111-111111111111',
    'c1111111-1111-1111-1111-111111111111',
    'Surgery Day Shift',
    'Operating room support and preparation',
    'b3333333-3333-3333-3333-333333333333',
    date_trunc('day', NOW()) + INTERVAL '1 day' + INTERVAL '8 hours',
    date_trunc('day', NOW()) + INTERVAL '1 day' + INTERVAL '16 hours',
    30, 6, 4, 'scheduled',
    'Surgery Center - Floor 2',
    '#34C759'
  ),
  (
    'e4444444-4444-4444-4444-444444444444',
    'a1111111-1111-1111-1111-111111111111',
    'c2222222-2222-2222-2222-222222222222',
    'Pediatrics Afternoon',
    'Pediatric ward afternoon care',
    'b4444444-4444-4444-4444-444444444444',
    date_trunc('day', NOW()) + INTERVAL '1 day' + INTERVAL '14 hours',
    date_trunc('day', NOW()) + INTERVAL '1 day' + INTERVAL '22 hours',
    30, 4, 2, 'scheduled',
    'Pediatrics Wing - Floor 4',
    '#FF9500'
  ),
  (
    'e5555555-5555-5555-5555-555555555555',
    'a1111111-1111-1111-1111-111111111111',
    NULL,
    'Weekend Emergency Coverage',
    'Weekend emergency department staffing',
    'b1111111-1111-1111-1111-111111111111',
    date_trunc('day', NOW()) + INTERVAL '2 days' + INTERVAL '7 hours',
    date_trunc('day', NOW()) + INTERVAL '2 days' + INTERVAL '19 hours',
    60, 8, 5, 'scheduled',
    'Emergency Wing - Floor 1',
    '#FF3B30'
  );

-- =============================================================================
-- 6. Linking accounts (optional — only if using seed companies)
-- Prefer the in-app flow: managers sign up and onboard their own company.
-- Staff are invited from Team with a Staff ID + invite code.
-- =============================================================================
-- If you still want to attach an existing auth user to Acme for testing:

/*
UPDATE profiles
SET
  company_id = 'a1111111-1111-1111-1111-111111111111',
  role = 'admin',
  department = 'Operations',
  position = 'Operations Manager'
WHERE email = 'YOUR_EMAIL@example.com';
*/

-- =============================================================================
-- Verify
-- =============================================================================
SELECT id, name, industry, email FROM companies ORDER BY name;
SELECT name, company_id FROM departments ORDER BY company_id, name;
SELECT title, status, start_time FROM shifts ORDER BY start_time;
