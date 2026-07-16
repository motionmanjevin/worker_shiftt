-- Task verification: enum + notify RPC + auto-notify trigger on task complete
-- Run entire file in Supabase SQL Editor

-- 1) Enum value
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'notification_type'
      AND e.enumlabel = 'task_verification'
  ) THEN
    ALTER TYPE notification_type ADD VALUE 'task_verification';
  END IF;
END $$;

-- 2) Manual / client RPC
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

  IF COALESCE(p_data, '{}'::jsonb) ? 'job_assignment_id'
     AND EXISTS (
       SELECT 1 FROM public.notifications n
       WHERE n.company_id = p_company_id
         AND n.data->>'job_assignment_id' = p_data->>'job_assignment_id'
         AND n.created_at > NOW() - INTERVAL '2 minutes'
     ) THEN
    RETURN 0;
  END IF;

  INSERT INTO public.notifications (user_id, company_id, type, title, message, data)
  SELECT p.id, p_company_id, v_type, p_title, p_message, COALESCE(p_data, '{}'::jsonb)
  FROM public.profiles p
  WHERE p.company_id = p_company_id
    AND p.role IN ('admin', 'super_admin')
    AND COALESCE(p.is_active, true) = true;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_company_admins(uuid, text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notify_company_admins(uuid, text, text, text, jsonb) TO authenticated;

-- 3) Automatic notify when staff marks a task completed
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
