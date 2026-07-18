import React, { useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { GlassButton } from '@/components/ui/GlassButton';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SettingsToggle } from '@/components/ui/SettingsToggle';
import { useAuthStore } from '@/stores/authStore';
import { settingsService } from '@/services/settingsService';

export default function AdminNotificationsSettings() {
  const { company, setCompany } = useAuthStore();
  const initial = useMemo(() => settingsService.getCompanyPrefs(company), [company]);
  const [prefs, setPrefs] = useState(initial.notifications!);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!company) return;
    setSaving(true);
    try {
      const updated = await settingsService.updateCompanyPrefs(company.id, company, {
        notifications: prefs,
      });
      setCompany(updated);
      Alert.alert('Saved', 'Notification preferences updated.');
      router.back();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <GlassHeader title="Notifications" onBack={() => router.back()} />
      <SectionHeader title="Admin alerts" />
      <SettingsToggle
        label="Task verification"
        subtitle="When staff marks a task complete"
        value={!!prefs.task_verification}
        onValueChange={(v) => setPrefs((p) => ({ ...p, task_verification: v }))}
      />
      <SettingsToggle
        label="Shift reminders"
        subtitle="Upcoming understaffed shifts"
        value={!!prefs.shift_reminders}
        onValueChange={(v) => setPrefs((p) => ({ ...p, shift_reminders: v }))}
      />
      <SettingsToggle
        label="Time-off requests"
        value={!!prefs.time_off}
        onValueChange={(v) => setPrefs((p) => ({ ...p, time_off: v }))}
      />
      <SettingsToggle
        label="Schedule changes"
        value={!!prefs.schedule_changes}
        onValueChange={(v) => setPrefs((p) => ({ ...p, schedule_changes: v }))}
      />
      <SettingsToggle
        label="Weekly digest"
        subtitle="Sunday summary of attendance & tasks"
        value={!!prefs.weekly_digest}
        onValueChange={(v) => setPrefs((p) => ({ ...p, weekly_digest: v }))}
        last
      />
      <GlassButton
        title="Save"
        onPress={save}
        loading={saving}
        fullWidth
        variant="dark"
        style={{ marginTop: 20 }}
      />
    </ScreenContainer>
  );
}
