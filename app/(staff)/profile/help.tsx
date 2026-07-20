import React from 'react';
import { StyleSheet, View, Text, Linking, Alert } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { GlassButton } from '@/components/ui/GlassButton';
import { colors, fonts, spacing } from '@/theme';

const FAQS = [
  {
    q: 'How do I clock in?',
    a: 'Open Home or Shifts, select today’s assignment, then Clock in. Complete tasks from the Tasks tab.',
  },
  {
    q: 'Why can’t I see tomorrow’s shift?',
    a: 'Your admin must assign you on the shift. Pull to refresh after they publish the roster.',
  },
  {
    q: 'Task marked complete — what next?',
    a: 'Admins may review CCTV verification. Keep working your remaining tasks meanwhile.',
  },
  {
    q: 'How do I update availability?',
    a: 'Profile → Availability. Choose preferred days and hours so scheduling can respect them.',
  },
];

export default function StaffHelpScreen() {
  const emailSupport = async () => {
    try {
      await Linking.openURL('mailto:support@workershift.app?subject=Staff%20help');
    } catch {
      Alert.alert('Email', 'support@workershift.app');
    }
  };

  return (
    <ScreenContainer>
      <GlassHeader title="Get help" onBack={() => router.back()} />
      <SectionHeader title="FAQ" />
      {FAQS.map((item) => (
        <View key={item.q} style={styles.faq}>
          <Text style={styles.q}>{item.q}</Text>
          <Text style={styles.a}>{item.a}</Text>
        </View>
      ))}
      <SectionHeader title="Contact" />
      <ListRow
        icon="mail-outline"
        label="Email support"
        showChevron
        onPress={emailSupport}
      />
      <ListRow
        icon="notifications-outline"
        label="Notifications"
        showChevron
        last
        onPress={() => router.push('/notifications')}
      />
      <GlassButton
        title="Email support"
        onPress={emailSupport}
        fullWidth
        variant="dark"
        style={{ marginTop: spacing.xl }}
      />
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
});
