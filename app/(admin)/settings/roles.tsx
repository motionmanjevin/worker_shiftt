import React, { useMemo, useState } from 'react';
import { StyleSheet, View, Text, Alert } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { GlassButton } from '@/components/ui/GlassButton';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SettingsToggle } from '@/components/ui/SettingsToggle';
import { useAuthStore } from '@/stores/authStore';
import { settingsService } from '@/services/settingsService';
import { colors, fonts, spacing, borderRadius } from '@/theme';

const MATRIX: Array<{ action: string; admin: boolean; staff: boolean }> = [
  { action: 'Create & edit shifts', admin: true, staff: false },
  { action: 'Invite / manage team', admin: true, staff: false },
  { action: 'View Insights & CCTV verify', admin: true, staff: false },
  { action: 'Clock in / complete tasks', admin: true, staff: true },
  { action: 'View own performance', admin: true, staff: true },
  { action: 'Request time off / swaps', admin: true, staff: true },
];

export default function RolesPermissionsScreen() {
  const { company, setCompany } = useAuthStore();
  const initial = useMemo(() => settingsService.getCompanyPrefs(company), [company]);
  const [prefs, setPrefs] = useState(initial.permissions!);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!company) return;
    setSaving(true);
    try {
      const updated = await settingsService.updateCompanyPrefs(company.id, company, {
        permissions: prefs,
      });
      setCompany(updated);
      Alert.alert('Saved', 'Permission preferences updated.');
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <GlassHeader title="Roles & permissions" onBack={() => router.back()} />

      <SectionHeader title="Role matrix" />
      <View style={styles.table}>
        <View style={styles.tableHead}>
          <Text style={[styles.cell, styles.head, { flex: 1.4 }]}>Capability</Text>
          <Text style={[styles.cell, styles.head]}>Admin</Text>
          <Text style={[styles.cell, styles.head]}>Staff</Text>
        </View>
        {MATRIX.map((row, i) => (
          <View key={row.action} style={[styles.tableRow, i === MATRIX.length - 1 && styles.noBorder]}>
            <Text style={[styles.cell, { flex: 1.4 }]}>{row.action}</Text>
            <Text style={[styles.cell, row.admin ? styles.yes : styles.no]}>
              {row.admin ? 'Yes' : '—'}
            </Text>
            <Text style={[styles.cell, row.staff ? styles.yes : styles.no]}>
              {row.staff ? 'Yes' : '—'}
            </Text>
          </View>
        ))}
      </View>

      <SectionHeader title="Staff policies" />
      <View style={styles.group}>
        <SettingsToggle
          label="Staff can request shift swaps"
          subtitle="Allow swap requests from the staff app"
          value={!!prefs.staff_can_request_swap}
          onValueChange={(v) => setPrefs((p) => ({ ...p, staff_can_request_swap: v }))}
        />
        <SettingsToggle
          label="Staff can request time off"
          value={!!prefs.staff_can_request_time_off}
          onValueChange={(v) => setPrefs((p) => ({ ...p, staff_can_request_time_off: v }))}
        />
        <SettingsToggle
          label="Staff see team performance"
          subtitle="If off, staff only see their own scores"
          value={!!prefs.staff_see_team_performance}
          onValueChange={(v) => setPrefs((p) => ({ ...p, staff_see_team_performance: v }))}
        />
        <SettingsToggle
          label="Require CCTV task verification"
          subtitle="Notify admins when tasks are marked complete"
          value={!!prefs.require_task_verification}
          onValueChange={(v) => setPrefs((p) => ({ ...p, require_task_verification: v }))}
          last
        />
      </View>

      <GlassButton title="Save permissions" onPress={save} loading={saving} fullWidth variant="dark" />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  table: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    marginBottom: spacing.xxl,
    overflow: 'hidden',
  },
  tableHead: {
    flexDirection: 'row',
    backgroundColor: colors.offWhite,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.separator,
  },
  noBorder: {},
  cell: {
    flex: 0.7,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.primary,
  },
  head: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.text.secondary },
  yes: { fontFamily: fonts.semiBold, color: colors.success },
  no: { color: colors.text.tertiary },
  group: { marginBottom: spacing.xl },
});
