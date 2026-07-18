import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { GlassButton } from '@/components/ui/GlassButton';
import { ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthStore } from '@/stores/authStore';
import { colors, fonts, spacing } from '@/theme';

export default function AdminSettingsScreen() {
  const { user, company, signOut } = useAuthStore();

  const handleSignOut = async () => {
    await signOut();
    router.replace('/(auth)/login');
  };

  return (
    <ScreenContainer>
      <GlassHeader title="Profile" />

      <View style={styles.profileCard}>
        <Avatar name={user?.full_name ?? 'U'} size={72} />
        <Text style={styles.profileName}>{user?.full_name}</Text>
        <Text style={styles.profileRole}>{user?.position ?? user?.role}</Text>
        <Text style={styles.profileEmail}>{user?.email}</Text>
      </View>

      <SectionHeader title="Workspace" />
      <View style={styles.group}>
        <ListRow
          icon="business-outline"
          label="Company profile"
          value={company?.name}
          showChevron
          onPress={() => router.push('/(admin)/settings/company')}
        />
        <ListRow
          icon="time-outline"
          label="Shift templates"
          subtitle="Industry packs & saved templates"
          showChevron
          onPress={() => router.push('/(admin)/settings/templates')}
        />
        <ListRow
          icon="shield-checkmark-outline"
          label="Roles & permissions"
          showChevron
          onPress={() => router.push('/(admin)/settings/roles')}
        />
        <ListRow
          icon="notifications-outline"
          label="Notifications"
          showChevron
          onPress={() => router.push('/(admin)/settings/notifications')}
        />
        <ListRow
          icon="document-text-outline"
          label="Reports & export"
          showChevron
          onPress={() => router.push('/(admin)/settings/reports')}
        />
        <ListRow
          icon="help-circle-outline"
          label="Get help"
          showChevron
          last
          onPress={() => router.push('/(admin)/settings/help')}
        />
      </View>

      <GlassButton title="Log out" onPress={handleSignOut} variant="outline" fullWidth style={styles.signOut} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    alignItems: 'center',
    paddingVertical: 8,
    marginBottom: spacing.xxl,
  },
  profileName: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.text.primary,
    marginTop: 14,
  },
  profileRole: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: 2,
  },
  profileEmail: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  group: { marginBottom: spacing.xxl },
  signOut: { marginTop: 4 },
});
