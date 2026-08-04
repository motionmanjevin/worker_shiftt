import { Profile, Shift, ScheduleRecommendationItem } from '@/types';
import { DEMO_STAFF, DEMO_SHIFTS } from '@/data/demo';
import { SALON_SKILL_HINTS } from '@/data/salon';
import { shiftService } from '@/services/shiftService';
import { staffService } from '@/services/staffService';
import { isSupabaseConfigured } from '@/lib/supabase';
import { apiRequest, isApiConfigured } from '@/lib/api';

interface OptimizationInput {
  shifts: Shift[];
  staff: Profile[];
  constraints?: {
    maxHoursPerWeek?: number;
    minRestHours?: number;
    skillMatching?: boolean;
  };
}

export const scheduleOptimizer = {
  async optimizeForCompany(companyId: string): Promise<ScheduleRecommendationItem[]> {
    if (!isSupabaseConfigured) {
      return this.getDemoRecommendations();
    }

    const [shifts, staff] = await Promise.all([
      shiftService.getShifts(companyId),
      staffService.getStaff(companyId),
    ]);

    const staffOnly = staff.filter((s) => s.role === 'staff');
    if (isApiConfigured) {
      try {
        return await this.optimizeViaApi(shifts, staffOnly);
      } catch {
        // Fall through to on-device optimizer
      }
    }

    return this.optimize({
      shifts,
      staff: staffOnly,
      constraints: { maxHoursPerWeek: 40, skillMatching: true },
    });
  },

  async optimizeViaApi(shifts: Shift[], staff: Profile[]): Promise<ScheduleRecommendationItem[]> {
    const rows = await apiRequest<
      Array<{
        shiftId?: string;
        staffId: string;
        staffName: string;
        shiftTitle: string;
        startTime: string;
        endTime: string;
        confidence: number;
        reason: string;
        kind?: 'fill' | 'backup' | 'review';
      }>
    >('/api/v1/schedule/optimize', {
      method: 'POST',
      body: {
        shifts: shifts.map((s) => ({
          id: s.id,
          title: s.title,
          description: s.description,
          notes: s.notes,
          startTime: s.start_time,
          endTime: s.end_time,
          status: s.status,
          minStaff: s.min_staff,
          maxStaff: s.max_staff,
          assignments: (s.assignments ?? []).map((a) => ({
            staffId: a.staff_id,
            staff: a.staff
              ? {
                  id: a.staff.id,
                  fullName: a.staff.full_name,
                  role: a.staff.role,
                  position: a.staff.position,
                  department: a.staff.department,
                  isActive: a.staff.is_active,
                  skills: a.staff.skills,
                }
              : undefined,
          })),
        })),
        staff: staff.map((s) => ({
          id: s.id,
          fullName: s.full_name,
          role: s.role,
          position: s.position,
          department: s.department,
          isActive: s.is_active,
          skills: s.skills,
        })),
        maxHoursPerWeek: 40,
        skillMatching: true,
      },
    });

    return rows.map((r) => ({
      shift_id: r.shiftId,
      staff_id: r.staffId,
      staff_name: r.staffName,
      shift_title: r.shiftTitle,
      start_time: r.startTime,
      end_time: r.endTime,
      confidence: r.confidence,
      reason: r.reason,
      kind: r.kind,
    }));
  },

  optimize(input: OptimizationInput): ScheduleRecommendationItem[] {
    const { shifts, staff, constraints } = input;
    const recommendations: ScheduleRecommendationItem[] = [];
    const staffHours: Record<string, number> = {};
    const maxHours = constraints?.maxHoursPerWeek ?? 40;

    // Seed hours from already-assigned upcoming work
    for (const shift of shifts) {
      if (shift.status === 'cancelled' || shift.status === 'completed') continue;
      const duration =
        (new Date(shift.end_time).getTime() - new Date(shift.start_time).getTime()) / 3600000;
      for (const a of shift.assignments ?? []) {
        staffHours[a.staff_id] = (staffHours[a.staff_id] ?? 0) + duration;
      }
    }

    const upcomingShifts = shifts
      .filter((s) => s.status === 'scheduled' || s.status === 'in_progress')
      .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

    for (const shift of upcomingShifts) {
      const shiftDuration =
        (new Date(shift.end_time).getTime() - new Date(shift.start_time).getTime()) / 3600000;
      const assignedIds = new Set((shift.assignments ?? []).map((a) => a.staff_id));
      const assignedCount = assignedIds.size;
      const minStaff = Math.max(1, shift.min_staff || 1);
      const maxStaff = Math.max(minStaff, shift.max_staff || minStaff + 2);

      // Open chairs: prefer filling to min first, then soft-fill toward max
      const hardNeeded = Math.max(0, minStaff - assignedCount);
      const softNeeded = Math.max(0, maxStaff - assignedCount);
      const fillTarget = hardNeeded > 0 ? hardNeeded : Math.min(1, softNeeded);

      const rankEligible = (excludeAssigned: boolean) =>
        staff
          .filter((s) => s.is_active)
          .filter((s) => (excludeAssigned ? !assignedIds.has(s.id) : true))
          .filter((s) => (staffHours[s.id] ?? 0) + shiftDuration <= maxHours)
          .map((s) => ({
            member: s,
            skillMatch: constraints?.skillMatching ? this.calculateSkillMatch(s, shift) : 0.8,
          }))
          .sort((a, b) => {
            if (b.skillMatch !== a.skillMatch) return b.skillMatch - a.skillMatch;
            return (staffHours[a.member.id] ?? 0) - (staffHours[b.member.id] ?? 0);
          });

      if (fillTarget > 0) {
        const eligible = rankEligible(true);
        const selected = eligible.slice(0, fillTarget);

        for (const { member, skillMatch } of selected) {
          const kind = hardNeeded > 0 ? 'fill' : 'backup';
          recommendations.push({
            shift_id: shift.id,
            staff_id: member.id,
            staff_name: member.full_name,
            shift_title: shift.title,
            start_time: shift.start_time,
            end_time: shift.end_time,
            confidence: Math.min(0.95, 0.62 + skillMatch * 0.33),
            kind,
            reason:
              kind === 'fill'
                ? this.generateReason(member, shift, skillMatch)
                : `Optional extra coverage · ${this.generateReason(member, shift, skillMatch)}`,
          });
          staffHours[member.id] = (staffHours[member.id] ?? 0) + shiftDuration;
          assignedIds.add(member.id);
        }
      }

      // Coverage reviews for people already on the shift
      for (const assignment of shift.assignments ?? []) {
        const member = staff.find((s) => s.id === assignment.staff_id) ?? assignment.staff;
        if (!member) continue;
        const skillMatch = this.calculateSkillMatch(member, shift);
        recommendations.push({
          shift_id: shift.id,
          staff_id: member.id,
          staff_name: member.full_name,
          shift_title: shift.title,
          start_time: shift.start_time,
          end_time: shift.end_time,
          confidence: Math.min(0.97, 0.55 + skillMatch * 0.4),
          kind: 'review',
          reason:
            skillMatch >= 0.75
              ? `Strong fit already assigned · ${member.position || 'stylist'} matches this service mix.`
              : `On roster · consider pairing with a stronger ${this.serviceLabel(shift)} specialist if volume spikes.`,
        });
      }

      // If still under max and someone strong is free, surface one more backup
      if (assignedIds.size < maxStaff && hardNeeded === 0) {
        const backups = rankEligible(true).filter((e) => e.skillMatch >= 0.7).slice(0, 1);
        for (const { member, skillMatch } of backups) {
          if (recommendations.some((r) => r.shift_id === shift.id && r.staff_id === member.id && r.kind === 'backup')) {
            continue;
          }
          recommendations.push({
            shift_id: shift.id,
            staff_id: member.id,
            staff_name: member.full_name,
            shift_title: shift.title,
            start_time: shift.start_time,
            end_time: shift.end_time,
            confidence: Math.min(0.92, 0.6 + skillMatch * 0.3),
            kind: 'backup',
            reason: `Recommended standby for ${this.serviceLabel(shift)} · free capacity under max staff.`,
          });
        }
      }
    }

    // Prefer actionable fills/backups first, then reviews
    const order = { fill: 0, backup: 1, review: 2 } as const;
    return recommendations
      .sort((a, b) => {
        const ka = order[a.kind ?? 'review'];
        const kb = order[b.kind ?? 'review'];
        if (ka !== kb) return ka - kb;
        return b.confidence - a.confidence;
      })
      .slice(0, 24);
  },

  serviceLabel(shift: Shift): string {
    const title = `${shift.title} ${shift.description ?? ''} ${shift.notes ?? ''}`.toLowerCase();
    if (/color|highlight|balayage|toner|bleach/.test(title)) return 'color';
    if (/style|blow|updo|bridal|extension/.test(title)) return 'styling';
    if (/front|reception|desk|check.?in|book/.test(title)) return 'front desk';
    if (/cut|fade|trim|barber/.test(title)) return 'cuts';
    return 'floor';
  },

  calculateSkillMatch(staff: Profile, shift: Shift): number {
    const title = `${shift.title} ${shift.description ?? ''} ${shift.notes ?? ''}`.toLowerCase();
    let bucket: keyof typeof SALON_SKILL_HINTS = 'cut';
    if (/color|highlight|balayage|toner|bleach/.test(title)) bucket = 'color';
    else if (/style|blow|updo|bridal|extension/.test(title)) bucket = 'style';
    else if (/front|reception|desk|check.?in|book/.test(title)) bucket = 'front';
    else if (/cut|fade|trim|barber/.test(title)) bucket = 'cut';

    const required = SALON_SKILL_HINTS[bucket];
    const staffSkills = (staff.skills ?? []).map((s) => s.toLowerCase());
    const position = `${staff.position ?? ''} ${staff.department ?? ''}`.toLowerCase();

    if (required.length === 0) return 0.7;

    const matches = required.filter(
      (r) =>
        staffSkills.some((s) => s.includes(r.toLowerCase()) || r.toLowerCase().includes(s)) ||
        position.includes(r.toLowerCase())
    );

    if (matches.length === 0 && staffSkills.length === 0) return 0.55;
    return Math.min(1, 0.4 + matches.length / required.length);
  },

  generateReason(staff: Profile, shift: Shift, skillMatch: number): string {
    const reasons: string[] = [];
    if (skillMatch >= 0.8) {
      reasons.push('Strong match for this salon service type');
    } else if (skillMatch >= 0.6) {
      reasons.push('Solid fit for chair / floor coverage');
    } else {
      reasons.push('Available to cover open slots');
    }
    if (staff.position) reasons.push(`${staff.position} on the team`);
    reasons.push('Within weekly hour limits');
    return reasons.join('. ') + '.';
  },

  getDemoRecommendations(): ScheduleRecommendationItem[] {
    return this.optimize({
      shifts: DEMO_SHIFTS,
      staff: DEMO_STAFF,
      constraints: { maxHoursPerWeek: 40, skillMatching: true },
    });
  },
};
