export type UserRole = 'admin' | 'staff' | 'super_admin';
export type ShiftStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
export type JobStatus = 'pending' | 'in_progress' | 'completed' | 'skipped';
export type AttendanceStatus = 'clocked_in' | 'clocked_out' | 'on_break' | 'late' | 'absent';
export type RequestStatus = 'pending' | 'approved' | 'rejected';
export type NotificationType =
  | 'shift_assigned'
  | 'shift_reminder'
  | 'shift_swap'
  | 'time_off'
  | 'performance'
  | 'system'
  | 'job_assigned'
  | 'task_verification';

export interface Company {
  id: string;
  name: string;
  logo_url?: string;
  industry?: string;
  address?: string;
  phone?: string;
  email?: string;
  timezone: string;
  settings?: Record<string, unknown>;
  created_at: string;
}

export interface Profile {
  id: string;
  company_id?: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  role: UserRole;
  phone?: string;
  department?: string;
  position?: string;
  employee_id?: string;
  hourly_rate?: number;
  skills: string[];
  availability?: Record<string, unknown>;
  is_active: boolean;
  hire_date?: string;
  created_at: string;
}

export interface StaffInvite {
  id: string;
  company_id: string;
  email: string;
  full_name: string;
  employee_id: string;
  department?: string;
  position?: string;
  phone?: string;
  hourly_rate?: number;
  skills: string[];
  invite_code: string;
  invited_by?: string;
  claimed_at?: string;
  claimed_by?: string;
  created_at: string;
}

export interface StaffInviteValidation {
  invite_id: string;
  email: string;
  full_name: string;
  employee_id: string;
  department?: string;
  position?: string;
  company_id: string;
  company_name: string;
}

export interface CompanyOnboardingInput {
  name: string;
  industry?: string;
  address?: string;
  phone?: string;
  email?: string;
  timezone?: string;
}

export interface CreateStaffInviteInput {
  email: string;
  full_name: string;
  employee_id: string;
  department?: string;
  position?: string;
  phone?: string;
  hourly_rate?: number;
  skills?: string[];
}

export interface Department {
  id: string;
  company_id: string;
  name: string;
  description?: string;
  manager_id?: string;
}

export interface Shift {
  id: string;
  company_id: string;
  template_id?: string;
  title: string;
  description?: string;
  department_id?: string;
  start_time: string;
  end_time: string;
  break_duration: number;
  max_staff: number;
  min_staff: number;
  status: ShiftStatus;
  location?: string;
  notes?: string;
  color: string;
  created_by?: string;
  created_at: string;
  assignments?: ShiftAssignment[];
  department?: Department;
}

export interface ShiftAssignment {
  id: string;
  shift_id: string;
  staff_id: string;
  status: ShiftStatus;
  assigned_at: string;
  assigned_by?: string;
  notes?: string;
  shift?: Shift;
  staff?: Profile;
}

export interface Job {
  id: string;
  company_id: string;
  title: string;
  description?: string;
  category?: string;
  estimated_duration?: number;
  priority: number;
  required_skills: string[];
  is_active: boolean;
}

export interface JobAssignment {
  id: string;
  job_id: string;
  shift_assignment_id: string;
  staff_id: string;
  status: JobStatus;
  started_at?: string;
  completed_at?: string;
  quality_score?: number;
  notes?: string;
  job?: Job;
}

export interface AttendanceRecord {
  id: string;
  shift_assignment_id: string;
  staff_id: string;
  clock_in?: string;
  clock_out?: string;
  break_start?: string;
  break_end?: string;
  status: AttendanceStatus;
  location_lat?: number;
  location_lng?: number;
  notes?: string;
}

export interface PerformanceMetric {
  id: string;
  staff_id: string;
  shift_assignment_id?: string;
  company_id: string;
  punctuality_score?: number;
  task_completion_rate?: number;
  quality_score?: number;
  efficiency_score?: number;
  overall_score?: number;
  jobs_completed: number;
  jobs_total: number;
  hours_worked?: number;
  ai_analysis?: string;
  ai_recommendations?: string[];
  period_start?: string;
  period_end?: string;
  created_at: string;
  staff?: Profile;
}

export interface ShiftAssigneeOverview {
  assignment_id: string;
  staff_id: string;
  staff?: Profile;
  assignment_status: ShiftStatus;
  clock_in?: string;
  clock_out?: string;
  tasks_total: number;
  tasks_completed: number;
  tasks_in_progress: number;
  tasks_pending: number;
  completion_rate: number;
  overall_score: number;
  punctuality_score: number;
  quality_score: number;
  activity_summary: string;
  tasks: Array<{
    id: string;
    title: string;
    status: JobStatus;
    started_at?: string;
    completed_at?: string;
  }>;
}

export interface ShiftOverview {
  shift: Shift;
  assignees: ShiftAssigneeOverview[];
  totals: {
    assignees: number;
    tasks_total: number;
    tasks_completed: number;
    clocked_in: number;
  };
}

export interface TimeOffRequest {
  id: string;
  staff_id: string;
  company_id: string;
  start_date: string;
  end_date: string;
  reason?: string;
  status: RequestStatus;
  reviewed_by?: string;
  reviewed_at?: string;
  review_notes?: string;
  created_at: string;
  staff?: Profile;
}

export interface ShiftSwapRequest {
  id: string;
  requester_assignment_id: string;
  target_staff_id?: string;
  status: RequestStatus;
  reason?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  company_id?: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

export interface ScheduleRecommendation {
  id: string;
  company_id: string;
  week_start: string;
  recommendations: ScheduleRecommendationItem[];
  applied: boolean;
  created_at: string;
}

export interface ScheduleRecommendationItem {
  shift_id?: string;
  staff_id: string;
  staff_name: string;
  shift_title: string;
  start_time: string;
  end_time: string;
  confidence: number;
  reason: string;
  /** fill = open slot, backup = optional coverage, review = existing assignee fit */
  kind?: 'fill' | 'backup' | 'review';
}

export interface TaskVerificationPayload {
  job_assignment_id: string;
  staff_id: string;
  staff_name: string;
  task_title: string;
  shift_title?: string;
  started_at?: string;
  completed_at?: string;
  claimed_at: string;
  footage_primary: string;
  footage_secondary: string;
}

export interface TaskVerificationVerdict {
  verdict: 'verified' | 'uncertain' | 'not_verified';
  confidence: number;
  summary: string;
  evidence: string[];
  timestamps: Array<{ label: string; at: string; note?: string }>;
}

export interface AttendanceMapEntry {
  staff_id: string;
  staff_name: string;
  date: string;
  clock_in?: string;
  clock_out?: string;
  status: string;
  duration_minutes?: number;
  late_minutes?: number;
}

export interface CreateShiftInput {
  company_id: string;
  title: string;
  description?: string;
  location?: string;
  notes?: string;
  start_time: string;
  end_time: string;
  break_duration?: number;
  min_staff?: number;
  max_staff?: number;
  color?: string;
  created_by?: string;
  /** Staff to assign, each with optional task titles for this shift */
  assignees?: Array<{
    staff_id: string;
    task_titles?: string[];
  }>;
}

export interface ShiftTemplate {
  id: string;
  company_id: string;
  name: string;
  start_time: string;
  end_time: string;
  break_duration: number;
  color: string;
  days_of_week: number[];
  created_at: string;
  /** Optional client-only enrichment when seeded from a pack */
  description?: string;
  min_staff?: number;
  max_staff?: number;
  suggested_tasks?: string[];
  industry?: string;
}

export interface ShiftTemplatePreset {
  id: string;
  industry: string;
  name: string;
  description: string;
  start_time: string;
  end_time: string;
  break_duration: number;
  color: string;
  days_of_week: number[];
  min_staff: number;
  max_staff: number;
  suggested_tasks: string[];
}

export interface IndustryTemplatePack {
  id: string;
  name: string;
  description: string;
  icon: string;
  templates: ShiftTemplatePreset[];
}

export interface CompanySettingsPrefs {
  notifications?: {
    task_verification?: boolean;
    shift_reminders?: boolean;
    time_off?: boolean;
    schedule_changes?: boolean;
    weekly_digest?: boolean;
  };
  permissions?: {
    staff_can_request_swap?: boolean;
    staff_can_request_time_off?: boolean;
    staff_see_team_performance?: boolean;
    require_task_verification?: boolean;
  };
  reports?: {
    include_attendance?: boolean;
    include_performance?: boolean;
    include_open_shifts?: boolean;
  };
}

export interface StaffSettingsPrefs {
  notifications?: {
    shift_assigned?: boolean;
    shift_reminders?: boolean;
    task_updates?: boolean;
    performance?: boolean;
  };
  availability?: {
    preferred_days?: number[];
    preferred_start?: string;
    preferred_end?: string;
    max_hours_per_week?: number;
    notes?: string;
  };
}

export interface DashboardStats {
  totalStaff: number;
  activeShifts: number;
  completedShifts: number;
  pendingRequests: number;
  avgPerformance: number;
  attendanceRate: number;
  upcomingShifts: number;
}

export interface AIAnalysisResult {
  overallScore: number;
  punctualityScore: number;
  taskCompletionRate: number;
  qualityScore: number;
  efficiencyScore: number;
  analysis: string;
  recommendations: string[];
  strengths: string[];
  areasForImprovement: string[];
}
