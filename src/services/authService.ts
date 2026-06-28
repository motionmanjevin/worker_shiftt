import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { getAuthRedirectUrl, parseAuthCallbackParams } from '@/lib/authRedirect';
import { Profile, Company, CompanyOnboardingInput, StaffInviteValidation } from '@/types';
import { DEMO_ADMIN, DEMO_STAFF_USER, DEMO_COMPANY } from '@/data/demo';

interface AuthSession {
  user: Profile;
  company: Company | null;
  isDemo: boolean;
}

export type SignUpResult =
  | { status: 'authenticated'; session: AuthSession }
  | { status: 'needs_confirmation'; email: string };

async function loadCompany(companyId?: string | null): Promise<Company | null> {
  if (!companyId) return null;
  const { data, error } = await supabase
    .from('companies')
    .select('*')
    .eq('id', companyId)
    .maybeSingle();
  if (error) throw error;
  return (data as Company) ?? null;
}

async function loadProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return (data as Profile) ?? null;
}

async function createCompanyFromPending(
  userId: string,
  meta: Record<string, unknown>
): Promise<void> {
  const name = String(meta.pending_company_name ?? '').trim();
  if (!name) return;

  const { error } = await supabase.rpc('create_company_for_admin', {
    p_name: name,
    p_industry: (meta.pending_company_industry as string) || null,
    p_address: (meta.pending_company_address as string) || null,
    p_phone: (meta.pending_company_phone as string) || null,
    p_email: (meta.pending_company_email as string) || null,
    p_timezone: (meta.pending_company_timezone as string) || 'UTC',
  });

  if (error) {
    // Already onboarded is fine (e.g. double call after confirm + sign-in)
    if (!/already belong/i.test(error.message)) throw error;
  }

  await supabase.auth.updateUser({
    data: {
      pending_company_name: null,
      pending_company_industry: null,
      pending_company_address: null,
      pending_company_phone: null,
      pending_company_email: null,
      pending_company_timezone: null,
    },
  });
}

async function claimInviteFromPending(meta: Record<string, unknown>): Promise<void> {
  const employeeId = String(meta.employee_id ?? '').trim();
  const inviteCode = String(meta.invite_code ?? '').trim();
  if (!employeeId || !inviteCode) return;

  const { error } = await supabase.rpc('claim_staff_invite', {
    p_employee_id: employeeId,
    p_invite_code: inviteCode,
  });

  if (error) {
    if (!/already used|Invalid/i.test(error.message)) throw error;
  }

  await supabase.auth.updateUser({
    data: {
      invite_code: null,
    },
  });
}

/** Finish company create / staff invite claim once the user has a confirmed session. */
export async function completePendingOnboarding(userId: string): Promise<AuthSession> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || user.id !== userId) {
    throw new Error('Not authenticated');
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  let profile = await loadProfile(userId);
  if (!profile) throw new Error('Profile not found');

  if (!profile.company_id) {
    if (meta.pending_company_name) {
      await createCompanyFromPending(userId, meta);
    } else if (meta.employee_id && meta.invite_code) {
      await claimInviteFromPending(meta);
    }
    profile = await loadProfile(userId);
    if (!profile) throw new Error('Profile not found after onboarding');
  }

  const company = await loadCompany(profile.company_id);
  return { user: profile, company, isDemo: false };
}

export const authService = {
  async signIn(email: string, password: string): Promise<AuthSession> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase not configured. Use demo mode to explore the app.');
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;

    return completePendingOnboarding(data.user.id);
  },

  /** Manager signup: create account (email confirm), company created after verification. */
  async signUpAdmin(
    email: string,
    password: string,
    fullName: string,
    company: CompanyOnboardingInput
  ): Promise<SignUpResult> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase not configured. Use demo mode to explore the app.');
    }

    if (!company.name.trim()) {
      throw new Error('Company name is required');
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: getAuthRedirectUrl(),
        data: {
          full_name: fullName,
          role: 'admin',
          pending_company_name: company.name.trim(),
          pending_company_industry: company.industry?.trim() ?? '',
          pending_company_address: company.address?.trim() ?? '',
          pending_company_phone: company.phone?.trim() ?? '',
          pending_company_email: company.email?.trim() || email,
          pending_company_timezone: company.timezone ?? 'UTC',
        },
      },
    });
    if (error) {
      const msg = error.message || 'Signup failed';
      if (/database error saving new user/i.test(msg)) {
        throw new Error(
          'Could not create your account (database trigger failed). Check that schema/onboarding SQL is applied, then try again.'
        );
      }
      throw error;
    }
    if (!data.user) throw new Error('Signup failed');

    // Supabase returns a user with empty identities when the email is already registered
    if (!data.session && (data.user.identities?.length ?? 0) === 0) {
      throw new Error('An account with this email already exists. Sign in or use a different email.');
    }

    // Confirm email enabled → no session until they click the link
    if (!data.session) {
      return { status: 'needs_confirmation', email };
    }

    await supabase
      .from('profiles')
      .update({ full_name: fullName, role: 'admin' })
      .eq('id', data.user.id);

    const session = await completePendingOnboarding(data.user.id);
    return { status: 'authenticated', session };
  },

  /** Staff first login: create account; invite claimed after email confirmation. */
  async setupStaffAccount(
    employeeId: string,
    inviteCode: string,
    password: string
  ): Promise<SignUpResult> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase not configured. Use demo mode to explore the app.');
    }

    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }

    const { data: inviteData, error: validateError } = await supabase.rpc('validate_staff_invite', {
      p_employee_id: employeeId.trim(),
      p_invite_code: inviteCode.trim(),
    });
    if (validateError) throw validateError;

    const invite = inviteData as StaffInviteValidation;
    if (!invite?.email) throw new Error('Invalid invite');

    const { data, error } = await supabase.auth.signUp({
      email: invite.email,
      password,
      options: {
        emailRedirectTo: getAuthRedirectUrl(),
        data: {
          full_name: invite.full_name,
          role: 'staff',
          employee_id: invite.employee_id,
          invite_code: inviteCode.trim(),
        },
      },
    });
    if (error) throw error;
    if (!data.user) throw new Error('Could not create staff account');

    if (!data.session) {
      return { status: 'needs_confirmation', email: invite.email };
    }

    const session = await completePendingOnboarding(data.user.id);
    return { status: 'authenticated', session };
  },

  async resendConfirmationEmail(email: string): Promise<void> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase not configured');
    }

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo: getAuthRedirectUrl(),
      },
    });
    if (error) throw error;
  },

  /** Confirm signup with the 6-digit code from the email (avoids broken localhost redirects). */
  async verifySignupOtp(email: string, token: string): Promise<AuthSession> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase not configured');
    }

    const code = token.replace(/\s/g, '');
    if (!/^\d{6,8}$/.test(code)) {
      throw new Error('Enter the 6-digit code from your email.');
    }

    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: code,
      type: 'signup',
    });
    if (error) throw error;
    if (!data.user) throw new Error('Verification failed');

    return completePendingOnboarding(data.user.id);
  },

  async createSessionFromUrl(url: string): Promise<AuthSession | null> {
    if (!isSupabaseConfigured) return null;

    const params = parseAuthCallbackParams(url);
    if (params.error) {
      throw new Error(params.error_description || params.error);
    }

    if (params.code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(params.code);
      if (error) throw error;
      if (!data.user) return null;
      return completePendingOnboarding(data.user.id);
    }

    if (params.access_token && params.refresh_token) {
      const { data, error } = await supabase.auth.setSession({
        access_token: params.access_token,
        refresh_token: params.refresh_token,
      });
      if (error) throw error;
      if (!data.user) return null;
      return completePendingOnboarding(data.user.id);
    }

    return null;
  },

  async validateStaffInvite(
    employeeId: string,
    inviteCode: string
  ): Promise<StaffInviteValidation> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase not configured');
    }

    const { data, error } = await supabase.rpc('validate_staff_invite', {
      p_employee_id: employeeId.trim(),
      p_invite_code: inviteCode.trim(),
    });
    if (error) throw error;
    return data as StaffInviteValidation;
  },

  async signOut(): Promise<void> {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
  },

  async getSession(): Promise<AuthSession | null> {
    if (!isSupabaseConfigured) return null;

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return null;

    try {
      return await completePendingOnboarding(session.user.id);
    } catch {
      const profile = await loadProfile(session.user.id);
      if (!profile) return null;
      const company = await loadCompany(profile.company_id);
      return { user: profile, company, isDemo: false };
    }
  },

  getDemoSession(role: 'admin' | 'staff'): AuthSession {
    return {
      user: role === 'admin' ? DEMO_ADMIN : DEMO_STAFF_USER,
      company: DEMO_COMPANY,
      isDemo: true,
    };
  },
};
