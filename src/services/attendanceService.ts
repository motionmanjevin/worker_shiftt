import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { AttendanceMapEntry, AttendanceRecord, Profile } from '@/types';
import { staffService } from '@/services/staffService';

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

export const attendanceService = {
  async getCompanyAttendanceMap(
    companyId: string,
    days = 7
  ): Promise<{ entries: AttendanceMapEntry[]; staff: Profile[]; dayKeys: string[] }> {
    const staff = (await staffService.getStaff(companyId)).filter((s) => s.role === 'staff');
    const staffIds = staff.map((s) => s.id);
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - (days - 1));

    const dayKeys: string[] = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(since);
      d.setDate(since.getDate() + i);
      dayKeys.push(d.toISOString().slice(0, 10));
    }

    if (!isSupabaseConfigured || staffIds.length === 0) {
      // Lightweight demo bars for today
      const today = dayKeys[dayKeys.length - 1];
      const entries: AttendanceMapEntry[] = staff.slice(0, 4).map((s, i) => {
        const inH = 8 + (i % 3);
        const outH = inH + 7 + (i % 2);
        const clock_in = `${today}T${String(inH).padStart(2, '0')}:05:00.000Z`;
        const clock_out = `${today}T${String(outH).padStart(2, '0')}:12:00.000Z`;
        return {
          staff_id: s.id,
          staff_name: s.full_name,
          date: today,
          clock_in,
          clock_out,
          status: 'clocked_out',
          duration_minutes: Math.round((outH - inH) * 60),
          late_minutes: i === 1 ? 12 : 0,
        };
      });
      return { entries, staff, dayKeys };
    }

    const { data, error } = await supabase
      .from('attendance_records')
      .select('*')
      .in('staff_id', staffIds)
      .gte('clock_in', since.toISOString())
      .order('clock_in', { ascending: true });

    if (error) throw error;

    const nameById = Object.fromEntries(staff.map((s) => [s.id, s.full_name]));
    const entries: AttendanceMapEntry[] = ((data as AttendanceRecord[]) ?? []).map((r) => {
      const clockIn = r.clock_in ?? new Date().toISOString();
      const duration =
        r.clock_in && r.clock_out
          ? Math.round((new Date(r.clock_out).getTime() - new Date(r.clock_in).getTime()) / 60000)
          : r.clock_in && !r.clock_out
            ? Math.round((Date.now() - new Date(r.clock_in).getTime()) / 60000)
            : undefined;
      return {
        staff_id: r.staff_id,
        staff_name: nameById[r.staff_id] ?? 'Staff',
        date: dayKey(clockIn),
        clock_in: r.clock_in,
        clock_out: r.clock_out,
        status: r.status,
        duration_minutes: duration,
      };
    });

    return { entries, staff, dayKeys };
  },
};
