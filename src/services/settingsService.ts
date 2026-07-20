import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import {
  Company,
  CompanySettingsPrefs,
  Profile,
  StaffSettingsPrefs,
} from '@/types';
import { Share } from 'react-native';
import { shiftService } from '@/services/shiftService';
import { performanceService } from '@/services/performanceService';
import { attendanceService } from '@/services/attendanceService';
import { staffService } from '@/services/staffService';

const staffPrefsKey = (userId: string) => `ws:staff-prefs:${userId}`;

export const settingsService = {
  async updateCompany(
    companyId: string,
    patch: Partial<Pick<Company, 'name' | 'industry' | 'address' | 'phone' | 'email' | 'timezone' | 'settings'>>
  ): Promise<Company> {
    if (!isSupabaseConfigured) {
      return {
        id: companyId,
        name: patch.name ?? 'Demo Co',
        timezone: patch.timezone ?? 'UTC',
        created_at: new Date().toISOString(),
        ...patch,
      } as Company;
    }
    const { data, error } = await supabase
      .from('companies')
      .update(patch)
      .eq('id', companyId)
      .select()
      .single();
    if (error) throw error;
    return data as Company;
  },

  async updateCompanyPrefs(companyId: string, current: Company | null, prefs: CompanySettingsPrefs) {
    const merged = {
      ...(current?.settings ?? {}),
      ...prefs,
      notifications: {
        ...((current?.settings as CompanySettingsPrefs | undefined)?.notifications ?? {}),
        ...(prefs.notifications ?? {}),
      },
      permissions: {
        ...((current?.settings as CompanySettingsPrefs | undefined)?.permissions ?? {}),
        ...(prefs.permissions ?? {}),
      },
      reports: {
        ...((current?.settings as CompanySettingsPrefs | undefined)?.reports ?? {}),
        ...(prefs.reports ?? {}),
      },
    };
    return this.updateCompany(companyId, { settings: merged });
  },

  getCompanyPrefs(company: Company | null): CompanySettingsPrefs {
    const s = (company?.settings ?? {}) as CompanySettingsPrefs;
    return {
      notifications: {
        task_verification: s.notifications?.task_verification ?? true,
        shift_reminders: s.notifications?.shift_reminders ?? true,
        time_off: s.notifications?.time_off ?? true,
        schedule_changes: s.notifications?.schedule_changes ?? true,
        weekly_digest: s.notifications?.weekly_digest ?? false,
      },
      permissions: {
        staff_can_request_swap: s.permissions?.staff_can_request_swap ?? true,
        staff_can_request_time_off: s.permissions?.staff_can_request_time_off ?? true,
        staff_see_team_performance: s.permissions?.staff_see_team_performance ?? false,
        require_task_verification: s.permissions?.require_task_verification ?? true,
      },
      reports: {
        include_attendance: s.reports?.include_attendance ?? true,
        include_performance: s.reports?.include_performance ?? true,
        include_open_shifts: s.reports?.include_open_shifts ?? true,
      },
    };
  },

  async updateProfile(
    userId: string,
    patch: Partial<Pick<Profile, 'full_name' | 'phone' | 'department' | 'position' | 'skills' | 'availability'>>
  ): Promise<Profile> {
    if (!isSupabaseConfigured) {
      return { id: userId, email: '', full_name: patch.full_name ?? 'User', role: 'staff', skills: [], is_active: true, created_at: new Date().toISOString(), ...patch } as Profile;
    }
    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', userId)
      .select()
      .single();
    if (error) throw error;
    return data as Profile;
  },

  async getStaffPrefs(userId: string): Promise<StaffSettingsPrefs> {
    try {
      const raw = await AsyncStorage.getItem(staffPrefsKey(userId));
      if (raw) return JSON.parse(raw) as StaffSettingsPrefs;
    } catch {
      /* ignore */
    }
    return {
      notifications: {
        shift_assigned: true,
        shift_reminders: true,
        task_updates: true,
        performance: true,
      },
      availability: {
        preferred_days: [1, 2, 3, 4, 5],
        preferred_start: '09:00',
        preferred_end: '17:00',
        max_hours_per_week: 40,
        notes: '',
      },
    };
  },

  async saveStaffPrefs(userId: string, prefs: StaffSettingsPrefs): Promise<void> {
    await AsyncStorage.setItem(staffPrefsKey(userId), JSON.stringify(prefs));
    // Mirror availability onto profile when possible
    if (prefs.availability && isSupabaseConfigured) {
      try {
        await supabase
          .from('profiles')
          .update({ availability: prefs.availability })
          .eq('id', userId);
      } catch {
        /* ignore */
      }
    }
  },

  async buildAdminReport(companyId: string, companyName: string, prefs: CompanySettingsPrefs): Promise<string> {
    const lines: string[] = [`${companyName} — Worker Shift report`, `Generated ${new Date().toLocaleString()}`, ''];

    const stats = await shiftService.getDashboardStats(companyId);
    lines.push('Overview');
    lines.push(`· Staff: ${stats.totalStaff}`);
    lines.push(`· Active shifts: ${stats.activeShifts}`);
    lines.push(`· Upcoming: ${stats.upcomingShifts}`);
    lines.push(`· Completed: ${stats.completedShifts}`);
    lines.push('');

    if (prefs.reports?.include_open_shifts) {
      const shifts = await shiftService.getUpcomingShifts(companyId, 10);
      lines.push('Upcoming shifts');
      if (shifts.length === 0) lines.push('· None scheduled');
      for (const s of shifts) {
        lines.push(
          `· ${s.title} — ${new Date(s.start_time).toLocaleString()} (${s.assignments?.length ?? 0} assigned)`
        );
      }
      lines.push('');
    }

    if (prefs.reports?.include_performance) {
      const metrics = await performanceService.getPerformanceMetrics(companyId);
      lines.push('Performance');
      if (metrics.length === 0) lines.push('· No scored staff yet');
      for (const m of metrics.slice(0, 10)) {
        lines.push(
          `· ${m.staff?.full_name ?? 'Staff'}: ${Math.round((m.overall_score ?? 0) * 100)} (${m.jobs_completed}/${m.jobs_total} tasks)`
        );
      }
      lines.push('');
    }

    if (prefs.reports?.include_attendance) {
      const { entries, staff } = await attendanceService.getCompanyAttendanceMap(companyId, 7);
      lines.push('Attendance (7 days)');
      lines.push(`· Punches logged: ${entries.length} across ${staff.length} staff`);
      const live = entries.filter((e) => e.clock_in && !e.clock_out).length;
      lines.push(`· Currently on floor: ${live}`);
      lines.push('');
    }

    const team = await staffService.getStaff(companyId);
    lines.push(`Team roster · ${team.filter((t) => t.role === 'staff').length} staff`);
    for (const m of team.filter((t) => t.role === 'staff').slice(0, 20)) {
      lines.push(`· ${m.full_name}${m.position ? ` — ${m.position}` : ''}`);
    }

    return lines.join('\n');
  },

  async shareText(title: string, message: string) {
    await Share.share({ title, message });
  },
};
