import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Job, JobAssignment } from '@/types';
import { DEMO_JOBS, DEMO_JOB_ASSIGNMENTS } from '@/data/demo';

export const jobService = {
  async getJobs(companyId: string): Promise<Job[]> {
    if (!isSupabaseConfigured) return DEMO_JOBS;

    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('company_id', companyId)
      .eq('is_active', true)
      .order('priority');

    if (error) throw error;
    return data as Job[];
  },

  async getStaffJobAssignments(staffId: string, shiftAssignmentId?: string): Promise<JobAssignment[]> {
    if (!isSupabaseConfigured) {
      let assignments = DEMO_JOB_ASSIGNMENTS.filter((ja) => ja.staff_id === staffId);
      if (shiftAssignmentId) {
        assignments = assignments.filter((ja) => ja.shift_assignment_id === shiftAssignmentId);
      }
      return assignments.map((ja) => ({
        ...ja,
        job: DEMO_JOBS.find((j) => j.id === ja.job_id),
      }));
    }

    let query = supabase
      .from('job_assignments')
      .select(`*, job:jobs(*)`)
      .eq('staff_id', staffId);

    if (shiftAssignmentId) {
      query = query.eq('shift_assignment_id', shiftAssignmentId);
    }

    const { data, error } = await query.order('created_at');
    if (error) throw error;
    return data as JobAssignment[];
  },

  async updateJobStatus(id: string, status: 'in_progress' | 'completed' | 'skipped'): Promise<JobAssignment> {
    if (!isSupabaseConfigured) {
      const assignment = DEMO_JOB_ASSIGNMENTS.find((ja) => ja.id === id);
      if (!assignment) throw new Error('Job assignment not found');
      const updated = {
        ...assignment,
        status,
        started_at: status === 'in_progress' ? new Date().toISOString() : assignment.started_at,
        completed_at: status === 'completed' ? new Date().toISOString() : undefined,
        job: DEMO_JOBS.find((j) => j.id === assignment.job_id),
      };
      if (status === 'completed') {
        const { notificationService } = await import('@/services/notificationService');
        const { useAuthStore } = await import('@/stores/authStore');
        const state = useAuthStore.getState();
        void notificationService.notifyAdminsTaskCompleted({
          companyId: state.company?.id ?? 'demo',
          staffId: assignment.staff_id,
          staffName: state.user?.full_name ?? 'Staff',
          jobAssignmentId: id,
          taskTitle: updated.job?.title ?? 'Task',
          completedAt: updated.completed_at,
          startedAt: updated.started_at,
        });
      }
      return updated as JobAssignment;
    }

    const updates: Record<string, unknown> = { status };
    if (status === 'in_progress') updates.started_at = new Date().toISOString();
    if (status === 'completed') updates.completed_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('job_assignments')
      .update(updates)
      .eq('id', id)
      .select(`*, job:jobs(*)`)
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new Error('Could not update task. You may not have permission.');

    const assignment = data as JobAssignment;
    // Admin notifications are created by DB trigger trg_job_assignment_completed.
    // No client RPC — that duplicate call was logging "0 admins" after the trigger already notified.
    return assignment;
  },

  async clockIn(shiftAssignmentId: string, staffId: string): Promise<void> {
    if (!isSupabaseConfigured) return;

    const { error: assignError } = await supabase
      .from('shift_assignments')
      .update({ status: 'in_progress' })
      .eq('id', shiftAssignmentId)
      .eq('staff_id', staffId);

    if (assignError) throw assignError;

    // Reuse open attendance row if already clocked in
    const { data: open } = await supabase
      .from('attendance_records')
      .select('id')
      .eq('shift_assignment_id', shiftAssignmentId)
      .eq('staff_id', staffId)
      .eq('status', 'clocked_in')
      .maybeSingle();

    if (open?.id) return;

    const { error } = await supabase.from('attendance_records').insert({
      shift_assignment_id: shiftAssignmentId,
      staff_id: staffId,
      clock_in: new Date().toISOString(),
      status: 'clocked_in',
    });

    if (error) throw error;
  },

  async clockOut(shiftAssignmentId: string, staffId: string): Promise<void> {
    if (!isSupabaseConfigured) return;

    const { data: open } = await supabase
      .from('attendance_records')
      .select('id')
      .eq('shift_assignment_id', shiftAssignmentId)
      .eq('staff_id', staffId)
      .eq('status', 'clocked_in')
      .order('clock_in', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (open?.id) {
      const { error } = await supabase
        .from('attendance_records')
        .update({ clock_out: new Date().toISOString(), status: 'clocked_out' })
        .eq('id', open.id);
      if (error) throw error;
    }

    await supabase
      .from('shift_assignments')
      .update({ status: 'completed' })
      .eq('id', shiftAssignmentId)
      .eq('staff_id', staffId);
  },

  async clockOutByAttendanceId(attendanceId: string): Promise<void> {
    if (!isSupabaseConfigured) return;

    const { error } = await supabase
      .from('attendance_records')
      .update({ clock_out: new Date().toISOString(), status: 'clocked_out' })
      .eq('id', attendanceId);

    if (error) throw error;
  },

  /** Ensure a company job exists for a title (salon task), return its id */
  async ensureJob(
    companyId: string,
    title: string,
    category?: string,
    estimatedDuration?: number
  ): Promise<string> {
    if (!isSupabaseConfigured) return `job-${title}`;

    const trimmed = title.trim();
    const { data: existing } = await supabase
      .from('jobs')
      .select('id')
      .eq('company_id', companyId)
      .eq('title', trimmed)
      .maybeSingle();

    if (existing?.id) return existing.id;

    const { data, error } = await supabase
      .from('jobs')
      .insert({
        company_id: companyId,
        title: trimmed,
        category: category ?? 'Salon',
        estimated_duration: estimatedDuration ?? 30,
        priority: 1,
        required_skills: [],
        is_active: true,
      })
      .select('id')
      .single();

    if (error) throw error;
    return data.id;
  },

  /** Replace task list for a staff member on a shift assignment */
  async syncTasksForAssignment(
    companyId: string,
    shiftAssignmentId: string,
    staffId: string,
    taskTitles: string[]
  ): Promise<void> {
    if (!isSupabaseConfigured) return;

    const { error: delErr } = await supabase
      .from('job_assignments')
      .delete()
      .eq('shift_assignment_id', shiftAssignmentId)
      .eq('staff_id', staffId);
    if (delErr) throw delErr;

    for (const title of taskTitles) {
      if (!title.trim()) continue;
      const jobId = await this.ensureJob(companyId, title);
      const { error } = await supabase.from('job_assignments').insert({
        job_id: jobId,
        shift_assignment_id: shiftAssignmentId,
        staff_id: staffId,
        status: 'pending',
      });
      if (error) throw error;
    }
  },
};
