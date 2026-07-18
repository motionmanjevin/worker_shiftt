import React from 'react';
import { StyleSheet, View, Text, Linking, Alert } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { GlassButton } from '@/components/ui/GlassButton';
import { colors, fonts, spacing, borderRadius } from '@/theme';

const FAQS = [
  {
    q: 'How do shift templates work?',
    a: 'Browse an industry pack under Shift templates, add presets you need, then tap Schedule tomorrow or create shifts from Shifts.',
  },
  {
    q: 'Why didn’t I get a task verification notice?',
    a: 'Make sure supabase/notify_task_verification.sql has been run, and Notifications → Task verification is enabled.',
  },
  {
    q: 'Insights performance is empty',
    a: 'Staff need completed tasks. Also run rls_jobs_performance.sql so admins can read job assignments.',
  },
  {
    q: 'How do I invite staff?',
    a: 'Open Team, create an invite with Staff ID + code, then have them set a password on Staff setup.',
  },
];

export default function AdminHelpScreen() {
  const emailSupport = async () => {
    const url = 'mailto:support@workershift.app?subject=Worker%20Shift%20help';
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Email', 'support@workershift.app');
    }
  };

  return (
    <ScreenContainer>
      <GlassHeader title="Get help" onBack={() => router.back()} />

      <SectionHeader title="FAQ" />
      {FAQS.map((item, i) => (
        <View key={item.q} style={[styles.faq, i === FAQS.length - 1 && { marginBottom: 24 }]}>
          <Text style={styles.q}>{item.q}</Text>
          <Text style={styles.a}>{item.a}</Text>
        </View>
      ))}

      <SectionHeader title="Contact" />
      <View style={styles.group}>
        <ListRow
          icon="mail-outline"
          label="Email support"
          value="support@workershift.app"
          showChevron
          onPress={emailSupport}
        />
        <ListRow
          icon="notifications-outline"
          label="Open notifications"
          showChevron
          last
          onPress={() => router.push('/notifications')}
        />
      </View>

      <GlassButton title="Email support" onPress={emailSupport} fullWidth variant="dark" />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  faq: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  q: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.text.primary,
    marginBottom: 4,
  },
  a: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  group: {
    marginBottom: spacing.xl,
    borderRadius: borderRadius.md,
  },
});
