import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, Alert, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { GlassButton } from '@/components/ui/GlassButton';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SettingsToggle } from '@/components/ui/SettingsToggle';
import { useAuthStore } from '@/stores/authStore';
import { settingsService } from '@/services/settingsService';
import { colors, fonts, spacing, borderRadius } from '@/theme';

export default function ReportsScreen() {
  const { company, setCompany } = useAuthStore();
  const initial = useMemo(() => settingsService.getCompanyPrefs(company), [company]);
  const [prefs, setPrefs] = useState(initial.reports!);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState('');

  const persist = async () => {
    if (!company) return;
    const updated = await settingsService.updateCompanyPrefs(company.id, company, { reports: prefs });
    setCompany(updated);
  };

  const generate = async () => {
    if (!company) return;
    setBusy(true);
    try {
      await persist();
      const text = await settingsService.buildAdminReport(
        company.id,
        company.name,
        { ...initial, reports: prefs }
      );
      setPreview(text);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not build report');
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    if (!preview) {
      await generate();
    }
    const message =
      preview ||
      (company
        ? await settingsService.buildAdminReport(company.id, company.name, {
            ...initial,
            reports: prefs,
          })
        : '');
    await settingsService.shareText(`${company?.name ?? 'Company'} report`, message);
  };

  return (
    <ScreenContainer>
      <GlassHeader title="Reports & export" onBack={() => router.back()} />
      <SectionHeader title="Include in report" />
      <SettingsToggle
        label="Attendance"
        value={!!prefs.include_attendance}
        onValueChange={(v) => setPrefs((p) => ({ ...p, include_attendance: v }))}
      />
      <SettingsToggle
        label="Performance"
        value={!!prefs.include_performance}
        onValueChange={(v) => setPrefs((p) => ({ ...p, include_performance: v }))}
      />
      <SettingsToggle
        label="Upcoming shifts"
        value={!!prefs.include_open_shifts}
        onValueChange={(v) => setPrefs((p) => ({ ...p, include_open_shifts: v }))}
        last
      />

      <GlassButton
        title="Generate preview"
        onPress={generate}
        loading={busy}
        fullWidth
        variant="dark"
        style={{ marginTop: 16 }}
      />
      <GlassButton
        title="Share / export"
        onPress={share}
        loading={busy}
        fullWidth
        variant="outline"
        style={{ marginTop: 10 }}
      />

      {!!preview && (
        <View style={styles.preview}>
          <Text style={styles.previewTitle}>Preview</Text>
          <Text style={styles.previewBody}>{preview}</Text>
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  preview: {
    marginTop: spacing.xl,
    padding: spacing.lg,
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.md,
    marginBottom: spacing.xxl,
  },
  previewTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.text.primary,
    marginBottom: 8,
  },
  previewBody: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    lineHeight: 20,
  },
});
