import { create } from 'zustand';
import { Profile, Company, CompanyOnboardingInput } from '@/types';
import { authService, SignUpResult } from '@/services/authService';

interface AuthState {
  user: Profile | null;
  company: Company | null;
  /** True only while restoring session on app boot — must NOT gate the whole app tree. */
  isInitializing: boolean;
  /** True during sign-in / sign-up button actions. */
  isLoading: boolean;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  setUser: (user: Profile | null) => void;
  setCompany: (company: Company | null) => void;
  setLoading: (loading: boolean) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUpAdmin: (
    email: string,
    password: string,
    fullName: string,
    company: CompanyOnboardingInput
  ) => Promise<SignUpResult>;
  setupStaffAccount: (
    employeeId: string,
    inviteCode: string,
    password: string
  ) => Promise<SignUpResult>;
  applySession: (session: {
    user: Profile;
    company: Company | null;
    isDemo?: boolean;
  }) => void;
  resendConfirmationEmail: (email: string) => Promise<void>;
  verifySignupOtp: (email: string, token: string) => Promise<void>;
  signOut: () => Promise<void>;
  initialize: () => Promise<void>;
  enterDemoMode: (role: 'admin' | 'staff') => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  company: null,
  isInitializing: true,
  isLoading: false,
  isAuthenticated: false,
  isDemoMode: false,

  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setCompany: (company) => set({ company }),
  setLoading: (isLoading) => set({ isLoading }),

  applySession: (session) => {
    set({
      user: session.user,
      company: session.company,
      isAuthenticated: true,
      isDemoMode: !!session.isDemo,
      isLoading: false,
      isInitializing: false,
    });
  },

  signIn: async (email, password) => {
    set({ isLoading: true });
    try {
      const { user, company } = await authService.signIn(email, password);
      set({ user, company, isAuthenticated: true, isDemoMode: false, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  signUpAdmin: async (email, password, fullName, company) => {
    set({ isLoading: true });
    try {
      const result = await authService.signUpAdmin(email, password, fullName, company);
      if (result.status === 'authenticated') {
        set({
          user: result.session.user,
          company: result.session.company,
          isAuthenticated: true,
          isDemoMode: false,
          isLoading: false,
        });
      } else {
        set({ isLoading: false });
      }
      return result;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  setupStaffAccount: async (employeeId, inviteCode, password) => {
    set({ isLoading: true });
    try {
      const result = await authService.setupStaffAccount(employeeId, inviteCode, password);
      if (result.status === 'authenticated') {
        set({
          user: result.session.user,
          company: result.session.company,
          isAuthenticated: true,
          isDemoMode: false,
          isLoading: false,
        });
      } else {
        set({ isLoading: false });
      }
      return result;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  resendConfirmationEmail: async (email) => {
    await authService.resendConfirmationEmail(email);
  },

  verifySignupOtp: async (email, token) => {
    set({ isLoading: true });
    try {
      const session = await authService.verifySignupOtp(email, token);
      set({
        user: session.user,
        company: session.company,
        isAuthenticated: true,
        isDemoMode: false,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  signOut: async () => {
    await authService.signOut();
    set({ user: null, company: null, isAuthenticated: false, isDemoMode: false });
  },

  initialize: async () => {
    set({ isInitializing: true });
    try {
      const session = await authService.getSession();
      if (session) {
        set({
          user: session.user,
          company: session.company,
          isAuthenticated: true,
          isDemoMode: session.isDemo,
          isInitializing: false,
        });
      } else {
        set({ isInitializing: false });
      }
    } catch {
      set({ isInitializing: false });
    }
  },

  enterDemoMode: (role) => {
    const demo = authService.getDemoSession(role);
    set({
      user: demo.user,
      company: demo.company,
      isAuthenticated: true,
      isDemoMode: true,
      isLoading: false,
      isInitializing: false,
    });
  },
}));
