import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Shift, ShiftAssignment, DashboardStats, CreateShiftInput, ShiftOverview, ShiftAssigneeOverview, JobAssignment, AttendanceRecord } from '@/types';
import {
  DEMO_SHIFTS,
  DEMO_ASSIGNMENTS,
  DEMO_DASHBOARD_STATS,
  DEMO_STAFF,
  DEMO_COMPANY,
} from '@/data/demo';
import { jobService } from '@/services/jobService';

export const shiftService = {
  async getShifts(companyId: string): Promise<Shift[]> {
    if (!isSupabaseConfigured) {
      return DEMO_SHIFTS.map((shift) => ({
        ...shift,
        assignments: DEMO_ASSIGNMENTS
          .filter((a) => a.shift_id === shift.id)
          .map((a) => ({
            ...a,
            staff: DEMO_STAFF.find((s) => s.id === a.staff_id),
          })),
      }));
    }

    const { data, error } = await supabase
      .from('shifts')
      .select(
        `
        *,
        assignments:shift_assignments(
          *,
          staff:profiles!shift_assignments_staff_id_fkey(*)
        )
      `
      )
      .eq('company_id', companyId)
      .order('start_time', { ascending: true });

    if (error) throw error;
    return data as Shift[];
  },

  async getShift(shiftId: string): Promise<Shift | null> {
    if (!isSupabaseConfigured) {
      return DEMO_SHIFTS.find((s) => s.id === shiftId) ?? null;
    }

    const { data, error } = await supabase
      .from('shifts')
      .select(
        `
        *,
        assignments:shift_assignments(
          *,
          staff:profiles!shift_assignments_staff_id_fkey(*)
        )
      `
      )
      .eq('id', shiftId)
      .maybeSingle();

    if (error) throw error;
    return data as Shift | null;
  },

  async getStaffShifts(staffId: string): Promise<ShiftAssignment[]> {
    if (!isSupabaseConfigured) {
      return DEMO_ASSIGNMENTS
        .filter((a) => a.staff_id === staffId)
        .map((a) => ({
          ...a,
          shift: DEMO_SHIFTS.find((s) => s.id === a.shift_id),
        }));
    }

    const { data, error } = await supabase
      .from('shift_assignments')
      .select(`*, shift:shifts(*)`)
      .eq('staff_id', staffId)
      .order('assigned_at', { ascending: false });

    if (error) throw error;
    return data as ShiftAssignment[];
  },

  async getUpcomingShifts(companyId: string, limit = 5): Promise<Shift[]> {
    const shifts = await this.getShifts(companyId);
    const now = new Date();
    return shifts
      .filter((s) => new Date(s.start_time) >= now || s.status === 'in_progress')
      .slice(0, limit);
  },

  async getDashboardStats(companyId: string): Promise<DashboardStats> {
    if (!isSupabaseConfigured) return DEMO_DASHBOARD_STATS;

    const [staffRes, shiftsRes, requestsRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id', { count: 'exact' })
        .eq('company_id', companyId)
        .eq('is_active', true),
      supabase.from('shifts').select('status').eq('company_id', companyId),
      supabase
        .from('time_off_requests')
        .select('id', { count: 'exact' })
        .eq('company_id', companyId)
        .eq('status', 'pending'),
    ]);

    const shifts = shiftsRes.data ?? [];
    return {
      totalStaff: staffRes.count ?? 0,
      activeShifts: shifts.filter((s) => s.status === 'in_progress').length,
      completedShifts: shifts.filter((s) => s.status === 'completed').length,
      pendingRequests: requestsRes.count ?? 0,
      avgPerformance: 0.91,
      attendanceRate: 0.96,
      upcomingShifts: shifts.filter((s) => s.status === 'scheduled').length,
    };
  },

  async createShift(input: CreateShiftInput): Promise<Shift> {
    if (!isSupabaseConfigured) {
      return {
        id: `shift-${Date.now()}`,
        company_id: DEMO_COMPANY.id,
        title: input.title,
        description: input.description,
        location: input.location,
        notes: input.notes,
        start_time: input.start_time,
        end_time: input.end_time,
        break_duration: input.break_duration ?? 30,
        max_staff: input.max_staff ?? 5,
        min_staff: input.min_staff ?? 1,
        status: 'scheduled',
        color: input.color ?? '#4A9EFF',
        created_at: new Date().toISOString(),
      };
    }

    const { assignees, ...shiftFields } = input;
    const { data, error } = await supabase
      .from('shifts')
      .insert({
        company_id: shiftFields.company_id,
        title: shiftFields.title.trim(),
        description: shiftFields.description ?? null,
        location: shiftFields.location ?? null,
        notes: shiftFields.notes ?? null,
        start_time: shiftFields.start_time,
        end_time: shiftFields.end_time,
        break_duration: shiftFields.break_duration ?? 30,
        min_staff: shiftFields.min_staff ?? 1,
        max_staff: shiftFields.max_staff ?? Math.max(shiftFields.min_staff ?? 1, assignees?.length ?? 1),
        color: shiftFields.color ?? '#4A9EFF',
        created_by: shiftFields.created_by ?? null,
        status: 'scheduled',
      })
      .select()
      .single();

    if (error) throw error;
    const shift = data as Shift;

    if (assignees?.length) {
      await this.syncAssignees(shift.id, shift.company_id, assignees, shiftFields.created_by);
    }

    return (await this.getShift(shift.id)) ?? shift;
  },

  async updateShift(
    shiftId: string,
    input: Partial<CreateShiftInput> & { status?: Shift['status'] }
  ): Promise<Shift> {
    if (!isSupabaseConfigured) {
      const existing = DEMO_SHIFTS.find((s) => s.id === shiftId);
      if (!existing) throw new Error('Shift not found');
      return { ...existing, ...input, title: input.title ?? existing.title } as Shift;
    }

    const { assignees, company_id: _c, created_by, ...fields } = input;
    const patch: Record<string, unknown> = {};
    if (fields.title !== undefined) patch.title = fields.title.trim();
    if (fields.description !== undefined) patch.description = fields.description;
    if (fields.location !== undefined) patch.location = fields.location;
    if (fields.notes !== undefined) patch.notes = fields.notes;
    if (fields.start_time !== undefined) patch.start_time = fields.start_time;
    if (fields.end_time !== undefined) patch.end_time = fields.end_time;
    if (fields.break_duration !== undefined) patch.break_duration = fields.break_duration;
    if (fields.min_staff !== undefined) patch.min_staff = fields.min_staff;
    if (fields.max_staff !== undefined) patch.max_staff = fields.max_staff;
    if (fields.color !== undefined) patch.color = fields.color;
    if (fields.status !== undefined) patch.status = fields.status;

    if (Object.keys(patch).length) {
      const { error } = await supabase.from('shifts').update(patch).eq('id', shiftId);
      if (error) throw error;
    }

    if (assignees) {
      const shift = await this.getShift(shiftId);
      if (!shift) throw new Error('Shift not found');
      await this.syncAssignees(shiftId, shift.company_id, assignees, created_by);
    }

    const updated = await this.getShift(shiftId);
    if (!updated) throw new Error('Shift not found');
    return updated;
  },

  /** Replace assignees + their task lists for a shift */
  async syncAssignees(
    shiftId: string,
    companyId: string,
    assignees: NonNullable<CreateShiftInput['assignees']>,
    assignedBy?: string
  ): Promise<void> {
    if (!isSupabaseConfigured) return;

    const { data: existing, error: exErr } = await supabase
      .from('shift_assignments')
      .select('id, staff_id')
      .eq('shift_id', shiftId);
    if (exErr) throw exErr;

    const wanted = new Set(assignees.map((a) => a.staff_id));
    const toRemove = (existing ?? []).filter((a) => !wanted.has(a.staff_id));
    if (toRemove.length) {
      const { error } = await supabase
        .from('shift_assignments')
        .delete()
        .in(
          'id',
          toRemove.map((a) => a.id)
        );
      if (error) throw error;
    }

    for (const assignee of assignees) {
      let assignmentId = (existing ?? []).find((a) => a.staff_id === assignee.staff_id)?.id;

      if (!assignmentId) {
        const { data, error } = await supabase
          .from('shift_assignments')
          .insert({
            shift_id: shiftId,
            staff_id: assignee.staff_id,
            assigned_by: assignedBy ?? null,
            status: 'scheduled',
          })
          .select('id')
          .single();
        if (error) throw error;
        assignmentId = data.id;
      }

      await jobService.syncTasksForAssignment(
        companyId,
        assignmentId,
        assignee.staff_id,
        assignee.task_titles ?? []
      );
    }
  },

  async assignStaff(shiftId: string, staffId: string, assignedBy?: string): Promise<ShiftAssignment> {
    if (!isSupabaseConfigured) {
      return {
        id: `assign-${Date.now()}`,
        shift_id: shiftId,
        staff_id: staffId,
        status: 'scheduled',
        assigned_at: new Date().toISOString(),
      };
    }

    const { data, error } = await supabase
      .from('shift_assignments')
      .insert({ shift_id: shiftId, staff_id: staffId, assigned_by: assignedBy ?? null })
      .select()
      .single();
    if (error) throw error;
    return data as ShiftAssignment;
  },

  async applyRecommendations(
    items: Array<{ shift_id?: string; staff_id: string }>,
    assignedBy?: string
  ): Promise<number> {
    let applied = 0;
    for (const item of items) {
      if (!item.shift_id) continue;
      try {
        await this.assignStaff(item.shift_id, item.staff_id, assignedBy);
        applied += 1;
      } catch {
        // skip duplicates / conflicts
      }
    }
    return applied;
  },

  /** Per-assignee completions, activity, and scores for one shift */
  async getShiftOverview(shiftId: string): Promise<ShiftOverview | null> {
    const shift = await this.getShift(shiftId);
    if (!shift) return null;

    const assignments = shift.assignments ?? [];
    const assignees: ShiftAssigneeOverview[] = [];

    for (const assignment of assignments) {
      let tasks: JobAssignment[] = [];
      let attendance: AttendanceRecord | null = null;

      if (isSupabaseConfigured) {
        const { data: jobRows } = await supabase
          .from('job_assignments')
          .select(`*, job:jobs(*)`)
          .eq('shift_assignment_id', assignment.id)
          .eq('staff_id', assignment.staff_id);

        tasks = (jobRows as JobAssignment[]) ?? [];

        const { data: att } = await supabase
          .from('attendance_records')
          .select('*')
          .eq('shift_assignment_id', assignment.id)
          .eq('staff_id', assignment.staff_id)
          .order('clock_in', { ascending: false })
          .limit(1)
          .maybeSingle();
        attendance = (att as AttendanceRecord) ?? null;
      }

      const completed = tasks.filter((t) => t.status === 'completed').length;
      const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
      const pending = tasks.filter((t) => t.status === 'pending').length;
      const total = tasks.length;
      const completionRate = total > 0 ? completed / total : 0;
      const quality =
        completed > 0
          ? tasks
              .filter((t) => t.status === 'completed')
              .reduce((s, t) => s + (t.quality_score ?? 0.88), 0) / completed
          : 0.75;

      let punctuality = 0.85;
      if (attendance?.clock_in) {
        const late =
          new Date(attendance.clock_in).getTime() - new Date(shift.start_time).getTime();
        if (late <= 5 * 60 * 1000) punctuality = 0.98;
        else if (late <= 15 * 60 * 1000) punctuality = 0.9;
        else if (late <= 30 * 60 * 1000) punctuality = 0.75;
        else punctuality = 0.55;
      } else if (assignment.status === 'scheduled' && total === 0) {
        punctuality = 0.7;
      }

      const efficiency = Math.min(0.98, Math.max(0.4, completionRate * 0.9 + (inProgress ? 0.05 : 0)));
      const overall = (punctuality + completionRate + quality + efficiency) / 4;

      let activity_summary = 'Not started';
      if (attendance?.clock_in && !attendance.clock_out) activity_summary = 'On the floor · clocked in';
      else if (attendance?.clock_out) activity_summary = 'Shift closed · clocked out';
      else if (assignment.status === 'in_progress') activity_summary = 'Shift in progress';
      else if (assignment.status === 'completed') activity_summary = 'Assignment completed';
      else if (completed > 0) activity_summary = `${completed}/${total} tasks done`;
      else if (total > 0) activity_summary = `${total} tasks assigned · waiting to start`;

      assignees.push({
        assignment_id: assignment.id,
        staff_id: assignment.staff_id,
        staff: assignment.staff,
        assignment_status: assignment.status,
        clock_in: attendance?.clock_in,
        clock_out: attendance?.clock_out,
        tasks_total: total,
        tasks_completed: completed,
        tasks_in_progress: inProgress,
        tasks_pending: pending,
        completion_rate: completionRate,
        overall_score: overall,
        punctuality_score: punctuality,
        quality_score: quality,
        activity_summary,
        tasks: tasks.map((t) => ({
          id: t.id,
          title: t.job?.title ?? 'Task',
          status: t.status,
          started_at: t.started_at,
          completed_at: t.completed_at,
        })),
      });
    }

    return {
      shift,
      assignees,
      totals: {
        assignees: assignees.length,
        tasks_total: assignees.reduce((s, a) => s + a.tasks_total, 0),
        tasks_completed: assignees.reduce((s, a) => s + a.tasks_completed, 0),
        clocked_in: assignees.filter((a) => a.clock_in && !a.clock_out).length,
      },
    };
  },
};
