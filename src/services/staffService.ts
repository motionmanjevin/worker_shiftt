import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Profile, TimeOffRequest, StaffInvite, CreateStaffInviteInput } from '@/types';
import { DEMO_STAFF, DEMO_TIME_OFF } from '@/data/demo';

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

const demoInvites: StaffInvite[] = [];

export const staffService = {
  async getStaff(companyId: string): Promise<Profile[]> {
    if (!isSupabaseConfigured) return DEMO_STAFF;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('company_id', companyId)
      .eq('is_active', true)
      .order('full_name');

    if (error) throw error;
    return data as Profile[];
  },

  async getStaffMember(id: string): Promise<Profile | null> {
    if (!isSupabaseConfigured) {
      return DEMO_STAFF.find((s) => s.id === id) ?? null;
    }

    const { data, error } = await supabase.from('profiles').select('*').eq('id', id).single();
    if (error) throw error;
    return data as Profile;
  },

  async getPendingInvites(companyId: string): Promise<StaffInvite[]> {
    if (!isSupabaseConfigured) {
      return demoInvites.filter((i) => i.company_id === companyId && !i.claimed_at);
    }

    const { data, error } = await supabase
      .from('staff_invites')
      .select('*')
      .eq('company_id', companyId)
      .is('claimed_at', null)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data as StaffInvite[];
  },

  async createStaffInvite(
    companyId: string,
    invitedBy: string,
    input: CreateStaffInviteInput
  ): Promise<StaffInvite> {
    const inviteCode = generateInviteCode();
    const payload = {
      company_id: companyId,
      email: input.email.trim().toLowerCase(),
      full_name: input.full_name.trim(),
      employee_id: input.employee_id.trim().toUpperCase(),
      department: input.department?.trim() || null,
      position: input.position?.trim() || null,
      phone: input.phone?.trim() || null,
      hourly_rate: input.hourly_rate ?? null,
      skills: input.skills ?? [],
      invite_code: inviteCode,
      invited_by: invitedBy,
    };

    if (!isSupabaseConfigured) {
      const invite: StaffInvite = {
        id: `invite-${Date.now()}`,
        ...payload,
        department: payload.department ?? undefined,
        position: payload.position ?? undefined,
        phone: payload.phone ?? undefined,
        hourly_rate: payload.hourly_rate ?? undefined,
        skills: payload.skills,
        created_at: new Date().toISOString(),
      };
      demoInvites.unshift(invite);
      return invite;
    }

    const { data, error } = await supabase
      .from('staff_invites')
      .insert(payload)
      .select()
      .single();

    if (error) throw error;
    return data as StaffInvite;
  },

  async getTimeOffRequests(companyId: string): Promise<TimeOffRequest[]> {
    if (!isSupabaseConfigured) {
      return DEMO_TIME_OFF.map((r) => ({
        ...r,
        staff: DEMO_STAFF.find((s) => s.id === r.staff_id),
      }));
    }

    const { data, error } = await supabase
      .from('time_off_requests')
      .select(`*, staff:profiles!time_off_requests_staff_id_fkey(*)`)
      .eq('company_id', companyId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data as TimeOffRequest[];
  },

  async updateTimeOffRequest(
    id: string,
    status: 'approved' | 'rejected',
    notes?: string
  ): Promise<void> {
    if (!isSupabaseConfigured) return;

    const { error } = await supabase
      .from('time_off_requests')
      .update({ status, review_notes: notes, reviewed_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw error;
  },
};
