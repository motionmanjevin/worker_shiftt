import { Profile, Company, Shift, ShiftAssignment, Job, JobAssignment, PerformanceMetric, Notification, DashboardStats, TimeOffRequest } from '@/types';

export const DEMO_COMPANY: Company = {
  id: 'demo-company-1',
  name: 'Acme Healthcare Group',
  industry: 'Healthcare',
  address: '123 Medical Center Dr, Boston, MA',
  phone: '+1 (555) 123-4567',
  email: 'admin@acmehealthcare.com',
  timezone: 'America/New_York',
  created_at: new Date().toISOString(),
};

export const DEMO_ADMIN: Profile = {
  id: 'demo-admin-1',
  company_id: DEMO_COMPANY.id,
  email: 'admin@acmehealthcare.com',
  full_name: 'Sarah Mitchell',
  role: 'admin',
  department: 'Operations',
  position: 'Operations Manager',
  employee_id: 'EMP-001',
  skills: ['Management', 'Scheduling', 'Analytics'],
  is_active: true,
  hire_date: '2020-03-15',
  created_at: new Date().toISOString(),
};

export const DEMO_STAFF: Profile[] = [
  {
    id: 'demo-staff-1',
    company_id: DEMO_COMPANY.id,
    email: 'james.wilson@acmehealthcare.com',
    full_name: 'James Wilson',
    role: 'staff',
    department: 'Emergency',
    position: 'Registered Nurse',
    employee_id: 'EMP-101',
    hourly_rate: 42.5,
    skills: ['Patient Care', 'Triage', 'IV Therapy'],
    is_active: true,
    hire_date: '2021-06-01',
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-staff-2',
    company_id: DEMO_COMPANY.id,
    email: 'maria.garcia@acmehealthcare.com',
    full_name: 'Maria Garcia',
    role: 'staff',
    department: 'ICU',
    position: 'Senior Nurse',
    employee_id: 'EMP-102',
    hourly_rate: 48.0,
    skills: ['Critical Care', 'Ventilator Management', 'Patient Assessment'],
    is_active: true,
    hire_date: '2019-09-15',
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-staff-3',
    company_id: DEMO_COMPANY.id,
    email: 'david.chen@acmehealthcare.com',
    full_name: 'David Chen',
    role: 'staff',
    department: 'Surgery',
    position: 'Surgical Technician',
    employee_id: 'EMP-103',
    hourly_rate: 38.0,
    skills: ['Sterile Technique', 'Equipment Setup', 'Surgical Assistance'],
    is_active: true,
    hire_date: '2022-01-10',
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-staff-4',
    company_id: DEMO_COMPANY.id,
    email: 'emily.brown@acmehealthcare.com',
    full_name: 'Emily Brown',
    role: 'staff',
    department: 'Pediatrics',
    position: 'Pediatric Nurse',
    employee_id: 'EMP-104',
    hourly_rate: 40.0,
    skills: ['Pediatric Care', 'Vaccination', 'Family Education'],
    is_active: true,
    hire_date: '2021-11-20',
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-staff-5',
    company_id: DEMO_COMPANY.id,
    email: 'michael.taylor@acmehealthcare.com',
    full_name: 'Michael Taylor',
    role: 'staff',
    department: 'Emergency',
    position: 'EMT',
    employee_id: 'EMP-105',
    hourly_rate: 32.0,
    skills: ['Emergency Response', 'Patient Transport', 'First Aid'],
    is_active: true,
    hire_date: '2023-04-05',
    created_at: new Date().toISOString(),
  },
];

function createShiftDate(daysFromNow: number, startHour: number, endHour: number): { start: string; end: string } {
  const start = new Date();
  start.setDate(start.getDate() + daysFromNow);
  start.setHours(startHour, 0, 0, 0);
  const end = new Date(start);
  end.setHours(endHour, 0, 0, 0);
  return { start: start.toISOString(), end: end.toISOString() };
}

export const DEMO_SHIFTS: Shift[] = [
  {
    id: 'shift-1',
    company_id: DEMO_COMPANY.id,
    title: 'Morning Emergency Shift',
    description: 'Emergency department morning coverage',
    department_id: 'dept-emergency',
    ...(() => { const d = createShiftDate(0, 7, 15); return { start_time: d.start, end_time: d.end }; })(),
    break_duration: 30,
    max_staff: 5,
    min_staff: 3,
    status: 'in_progress',
    location: 'Emergency Wing - Floor 1',
    color: '#007AFF',
    created_at: new Date().toISOString(),
  },
  {
    id: 'shift-2',
    company_id: DEMO_COMPANY.id,
    title: 'ICU Night Shift',
    description: 'Intensive care unit overnight monitoring',
    department_id: 'dept-icu',
    ...(() => { const d = createShiftDate(0, 19, 7); return { start_time: d.start, end_time: d.end }; })(),
    break_duration: 45,
    max_staff: 4,
    min_staff: 2,
    status: 'scheduled',
    location: 'ICU - Floor 3',
    color: '#5856D6',
    created_at: new Date().toISOString(),
  },
  {
    id: 'shift-3',
    company_id: DEMO_COMPANY.id,
    title: 'Surgery Day Shift',
    description: 'Operating room support and preparation',
    department_id: 'dept-surgery',
    ...(() => { const d = createShiftDate(1, 8, 16); return { start_time: d.start, end_time: d.end }; })(),
    break_duration: 30,
    max_staff: 6,
    min_staff: 4,
    status: 'scheduled',
    location: 'Surgery Center - Floor 2',
    color: '#34C759',
    created_at: new Date().toISOString(),
  },
  {
    id: 'shift-4',
    company_id: DEMO_COMPANY.id,
    title: 'Pediatrics Afternoon',
    description: 'Pediatric ward afternoon care',
    department_id: 'dept-pediatrics',
    ...(() => { const d = createShiftDate(1, 14, 22); return { start_time: d.start, end_time: d.end }; })(),
    break_duration: 30,
    max_staff: 4,
    min_staff: 2,
    status: 'scheduled',
    location: 'Pediatrics Wing - Floor 4',
    color: '#FF9500',
    created_at: new Date().toISOString(),
  },
  {
    id: 'shift-5',
    company_id: DEMO_COMPANY.id,
    title: 'Weekend Emergency Coverage',
    description: 'Weekend emergency department staffing',
    department_id: 'dept-emergency',
    ...(() => { const d = createShiftDate(2, 7, 19); return { start_time: d.start, end_time: d.end }; })(),
    break_duration: 60,
    max_staff: 8,
    min_staff: 5,
    status: 'scheduled',
    location: 'Emergency Wing - Floor 1',
    color: '#FF3B30',
    created_at: new Date().toISOString(),
  },
];

export const DEMO_ASSIGNMENTS: ShiftAssignment[] = [
  { id: 'assign-1', shift_id: 'shift-1', staff_id: 'demo-staff-1', status: 'in_progress', assigned_at: new Date().toISOString() },
  { id: 'assign-2', shift_id: 'shift-1', staff_id: 'demo-staff-5', status: 'in_progress', assigned_at: new Date().toISOString() },
  { id: 'assign-3', shift_id: 'shift-2', staff_id: 'demo-staff-2', status: 'scheduled', assigned_at: new Date().toISOString() },
  { id: 'assign-4', shift_id: 'shift-3', staff_id: 'demo-staff-3', status: 'scheduled', assigned_at: new Date().toISOString() },
  { id: 'assign-5', shift_id: 'shift-4', staff_id: 'demo-staff-4', status: 'scheduled', assigned_at: new Date().toISOString() },
];

export const DEMO_JOBS: Job[] = [
  { id: 'job-1', company_id: DEMO_COMPANY.id, title: 'Patient Triage Assessment', description: 'Assess and prioritize incoming patients', category: 'Clinical', estimated_duration: 15, priority: 1, required_skills: ['Triage'], is_active: true },
  { id: 'job-2', company_id: DEMO_COMPANY.id, title: 'IV Line Setup', description: 'Establish IV access for patients', category: 'Clinical', estimated_duration: 20, priority: 2, required_skills: ['IV Therapy'], is_active: true },
  { id: 'job-3', company_id: DEMO_COMPANY.id, title: 'Medication Administration', description: 'Administer prescribed medications', category: 'Clinical', estimated_duration: 10, priority: 1, required_skills: ['Patient Care'], is_active: true },
  { id: 'job-4', company_id: DEMO_COMPANY.id, title: 'Equipment Sterilization', description: 'Sterilize surgical instruments', category: 'Support', estimated_duration: 30, priority: 2, required_skills: ['Sterile Technique'], is_active: true },
  { id: 'job-5', company_id: DEMO_COMPANY.id, title: 'Patient Vitals Monitoring', description: 'Monitor and record patient vital signs', category: 'Clinical', estimated_duration: 10, priority: 1, required_skills: ['Patient Assessment'], is_active: true },
  { id: 'job-6', company_id: DEMO_COMPANY.id, title: 'Ward Rounds Documentation', description: 'Document patient status during rounds', category: 'Administrative', estimated_duration: 25, priority: 3, required_skills: ['Patient Care'], is_active: true },
];

export const DEMO_JOB_ASSIGNMENTS: JobAssignment[] = [
  { id: 'ja-1', job_id: 'job-1', shift_assignment_id: 'assign-1', staff_id: 'demo-staff-1', status: 'completed', started_at: new Date(Date.now() - 3600000).toISOString(), completed_at: new Date(Date.now() - 2700000).toISOString(), quality_score: 0.95 },
  { id: 'ja-2', job_id: 'job-2', shift_assignment_id: 'assign-1', staff_id: 'demo-staff-1', status: 'completed', started_at: new Date(Date.now() - 2700000).toISOString(), completed_at: new Date(Date.now() - 1500000).toISOString(), quality_score: 0.88 },
  { id: 'ja-3', job_id: 'job-3', shift_assignment_id: 'assign-1', staff_id: 'demo-staff-1', status: 'in_progress', started_at: new Date(Date.now() - 900000).toISOString() },
  { id: 'ja-4', job_id: 'job-5', shift_assignment_id: 'assign-1', staff_id: 'demo-staff-1', status: 'pending' },
  { id: 'ja-5', job_id: 'job-1', shift_assignment_id: 'assign-2', staff_id: 'demo-staff-5', status: 'completed', started_at: new Date(Date.now() - 3000000).toISOString(), completed_at: new Date(Date.now() - 2400000).toISOString(), quality_score: 0.92 },
];

export const DEMO_PERFORMANCE: PerformanceMetric[] = [
  {
    id: 'perf-1', staff_id: 'demo-staff-1', company_id: DEMO_COMPANY.id,
    punctuality_score: 0.95, task_completion_rate: 0.92, quality_score: 0.91,
    efficiency_score: 0.88, overall_score: 0.92, jobs_completed: 45, jobs_total: 48,
    hours_worked: 168, period_start: '2026-06-01', period_end: '2026-06-30',
    ai_analysis: 'James consistently demonstrates excellent clinical skills with strong punctuality. Task completion rate is above department average.',
    ai_recommendations: ['Consider leadership training for team lead role', 'Excellent candidate for mentoring new staff'],
    created_at: new Date().toISOString(),
  },
  {
    id: 'perf-2', staff_id: 'demo-staff-2', company_id: DEMO_COMPANY.id,
    punctuality_score: 0.98, task_completion_rate: 0.96, quality_score: 0.94,
    efficiency_score: 0.93, overall_score: 0.95, jobs_completed: 52, jobs_total: 54,
    hours_worked: 172, period_start: '2026-06-01', period_end: '2026-06-30',
    ai_analysis: 'Maria is a top performer in the ICU department with exceptional quality scores and near-perfect attendance.',
    ai_recommendations: ['Recommend for senior nurse promotion', 'Assign as preceptor for new ICU staff'],
    created_at: new Date().toISOString(),
  },
  {
    id: 'perf-3', staff_id: 'demo-staff-3', company_id: DEMO_COMPANY.id,
    punctuality_score: 0.88, task_completion_rate: 0.85, quality_score: 0.87,
    efficiency_score: 0.82, overall_score: 0.86, jobs_completed: 38, jobs_total: 44,
    hours_worked: 160, period_start: '2026-06-01', period_end: '2026-06-30',
    ai_analysis: 'David shows solid performance with room for improvement in task completion efficiency.',
    ai_recommendations: ['Provide additional training on time management', 'Pair with senior technician for skill development'],
    created_at: new Date().toISOString(),
  },
];

export const DEMO_NOTIFICATIONS: Notification[] = [
  { id: 'notif-1', user_id: 'demo-admin-1', company_id: DEMO_COMPANY.id, type: 'shift_assigned', title: 'New Shift Created', message: 'Morning Emergency Shift has been scheduled for today', is_read: false, created_at: new Date(Date.now() - 3600000).toISOString() },
  { id: 'notif-2', user_id: 'demo-admin-1', company_id: DEMO_COMPANY.id, type: 'time_off', title: 'Time Off Request', message: 'Emily Brown requested time off for July 20-22', is_read: false, created_at: new Date(Date.now() - 7200000).toISOString() },
  { id: 'notif-3', user_id: 'demo-admin-1', company_id: DEMO_COMPANY.id, type: 'performance', title: 'Performance Alert', message: 'Weekly performance reports are ready for review', is_read: true, created_at: new Date(Date.now() - 86400000).toISOString() },
  { id: 'notif-4', user_id: 'demo-staff-1', company_id: DEMO_COMPANY.id, type: 'shift_reminder', title: 'Shift Starting Soon', message: 'Your Morning Emergency Shift starts in 30 minutes', is_read: false, created_at: new Date(Date.now() - 1800000).toISOString() },
  { id: 'notif-5', user_id: 'demo-staff-1', company_id: DEMO_COMPANY.id, type: 'job_assigned', title: 'New Job Assigned', message: 'Patient Vitals Monitoring has been assigned to you', is_read: false, created_at: new Date(Date.now() - 600000).toISOString() },
];

export const DEMO_TIME_OFF: TimeOffRequest[] = [
  { id: 'to-1', staff_id: 'demo-staff-4', company_id: DEMO_COMPANY.id, start_date: '2026-07-20', end_date: '2026-07-22', reason: 'Family vacation', status: 'pending', created_at: new Date().toISOString() },
  { id: 'to-2', staff_id: 'demo-staff-3', company_id: DEMO_COMPANY.id, start_date: '2026-07-25', end_date: '2026-07-25', reason: 'Medical appointment', status: 'pending', created_at: new Date().toISOString() },
];

export const DEMO_DASHBOARD_STATS: DashboardStats = {
  totalStaff: 5,
  activeShifts: 1,
  completedShifts: 12,
  pendingRequests: 2,
  avgPerformance: 0.91,
  attendanceRate: 0.96,
  upcomingShifts: 4,
};

export const DEMO_STAFF_USER = DEMO_STAFF[0];
