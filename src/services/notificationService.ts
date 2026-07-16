import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Notification, TaskVerificationPayload } from '@/types';
import { DEMO_NOTIFICATIONS } from '@/data/demo';

const demoStore: Notification[] = [...DEMO_NOTIFICATIONS];

export const CCTV_FOOTAGE = {
  primary:
    'https://pub-12cca1351fa148f9a39e3866e22bef21.r2.dev/raw_footage/footage_20260523_104204_partial.mp4',
  secondary:
    'https://pub-12cca1351fa148f9a39e3866e22bef21.r2.dev/raw_temp/temp_query_20260524_233325.mp4',
} as const;

async function resolveCompanyId(preferred?: string, staffId?: string): Promise<string | null> {
  if (preferred) return preferred;
  if (!staffId || !isSupabaseConfigured) return null;
  const { data } = await supabase.from('profiles').select('company_id').eq('id', staffId).maybeSingle();
  return (data?.company_id as string | undefined) ?? null;
}

export const notificationService = {
  async getNotifications(userId: string): Promise<Notification[]> {
    if (!isSupabaseConfigured) {
      return demoStore.filter((n) => n.user_id === userId);
    }

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;
    return data as Notification[];
  },

  async markAsRead(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const n = demoStore.find((x) => x.id === id);
      if (n) n.is_read = true;
      return;
    }

    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    if (error) throw error;
  },

  async markAllAsRead(userId: string): Promise<void> {
    if (!isSupabaseConfigured) {
      demoStore.forEach((n) => {
        if (n.user_id === userId) n.is_read = true;
      });
      return;
    }

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) throw error;
  },

  getUnreadCount(notifications: Notification[]): number {
    return notifications.filter((n) => !n.is_read).length;
  },

  /**
   * Notify company admins that a staff member claimed a task complete.
   * Prefer DB trigger (on_job_assignment_completed); this is a client-side backup via RPC.
   */
  async notifyAdminsTaskCompleted(input: {
    companyId: string;
    staffId: string;
    staffName: string;
    jobAssignmentId: string;
    taskTitle: string;
    shiftTitle?: string;
    startedAt?: string;
    completedAt?: string;
  }): Promise<{ notified: number; via: 'demo' | 'rpc' | 'none'; error?: string }> {
    const companyId = await resolveCompanyId(input.companyId || undefined, input.staffId);
    const payload: TaskVerificationPayload = {
      job_assignment_id: input.jobAssignmentId,
      staff_id: input.staffId,
      staff_name: input.staffName,
      task_title: input.taskTitle,
      shift_title: input.shiftTitle,
      started_at: input.startedAt,
      completed_at: input.completedAt,
      claimed_at: new Date().toISOString(),
      footage_primary: CCTV_FOOTAGE.primary,
      footage_secondary: CCTV_FOOTAGE.secondary,
    };

    const title = 'Task claimed complete';
    const message = `${input.staffName} marked “${input.taskTitle}” as done — review CCTV verification.`;

    if (!isSupabaseConfigured) {
      const adminId = DEMO_NOTIFICATIONS.find((n) => n.user_id)?.user_id ?? input.staffId;
      demoStore.unshift({
        id: `notif-verify-${Date.now()}`,
        user_id: adminId,
        company_id: companyId ?? 'demo',
        type: 'task_verification',
        title,
        message,
        data: payload as unknown as Record<string, unknown>,
        is_read: false,
        created_at: new Date().toISOString(),
      });
      return { notified: 1, via: 'demo' };
    }

    if (!companyId) {
      console.warn('notifyAdminsTaskCompleted: missing company id');
      return { notified: 0, via: 'none', error: 'missing company id' };
    }

    // Prefer task_verification; fall back to system if enum not migrated yet
    for (const type of ['task_verification', 'system'] as const) {
      const { data, error } = await supabase.rpc('notify_company_admins', {
        p_company_id: companyId,
        p_type: type,
        p_title: title,
        p_message: message,
        p_data: payload,
      });

      if (!error) {
        const count = typeof data === 'number' ? data : Number(data ?? 0);
        // 0 is normal when the DB trigger already inserted the notification
        return { notified: count, via: 'rpc' };
      }

      // Function missing / enum issue — try next type or give up
      console.warn('notify_company_admins failed', type, error.message);
      if (!/task_verification|invalid input value|function .* does not exist/i.test(error.message)) {
        return { notified: 0, via: 'none', error: error.message };
      }
    }

    return {
      notified: 0,
      via: 'none',
      error:
        'Could not notify admins. Run supabase/notify_task_verification.sql in the Supabase SQL Editor.',
    };
  },
};
