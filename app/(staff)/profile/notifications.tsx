import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { GlassButton } from '@/components/ui/GlassButton';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SettingsToggle } from '@/components/ui/SettingsToggle';
import { useAuthStore } from '@/stores/authStore';
import { settingsService } from '@/services/settingsService';
import { StaffSettingsPrefs } from '@/types';

export default function StaffNotificationsSettings() {
  const { user } = useAuthStore();
  const [prefs, setPrefs] = useState<StaffSettingsPrefs['notifications']>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    settingsService.getStaffPrefs(user.id).then((p) => setPrefs(p.notifications));
  }, [user]);

  const save = async () => {
    if (!user || !prefs) return;
    setSaving(true);
    try {
      const current = await settingsService.getStaffPrefs(user.id);
      await settingsService.saveStaffPrefs(user.id, { ...current, notifications: prefs });
      Alert.alert('Saved', 'Notification preferences updated.');
      router.back();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  if (!prefs) {
    return (
      <ScreenContainer>
        <GlassHeader title="Notifications" onBack={() => router.back()} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <GlassHeader title="Notifications" onBack={() => router.back()} />
      <SectionHeader title="Alerts" />
      <SettingsToggle
        label="Shift assigned"
        value={!!prefs.shift_assigned}
        onValueChange={(v) => setPrefs((p) => ({ ...p!, shift_assigned: v }))}
      />
      <SettingsToggle
        label="Shift reminders"
        value={!!prefs.shift_reminders}
        onValueChange={(v) => setPrefs((p) => ({ ...p!, shift_reminders: v }))}
      />
      <SettingsToggle
        label="Task updates"
        value={!!prefs.task_updates}
        onValueChange={(v) => setPrefs((p) => ({ ...p!, task_updates: v }))}
      />
      <SettingsToggle
        label="Performance updates"
        value={!!prefs.performance}
        onValueChange={(v) => setPrefs((p) => ({ ...p!, performance: v }))}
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
