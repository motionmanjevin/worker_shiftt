import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { GlassButton } from '@/components/ui/GlassButton';
import { ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { useAuthStore } from '@/stores/authStore';
import { colors, fonts, spacing } from '@/theme';
import { formatDate } from '@/utils/format';

export default function StaffProfileScreen() {
  const { user, company, signOut } = useAuthStore();

  const handleSignOut = async () => {
    await signOut();
    router.replace('/(auth)/login');
  };

  return (
    <ScreenContainer>
      <GlassHeader title="Profile" />

      <View style={styles.profileCard}>
        <Avatar name={user?.full_name ?? 'U'} size={80} />
        <Text style={styles.name}>{user?.full_name}</Text>
        <Text style={styles.position}>
          {user?.position}
          {user?.department ? ` · ${user.department}` : ''}
        </Text>
      </View>

      <SectionHeader title="About you" />
      <View style={styles.group}>
        <ListRow label="Email" value={user?.email ?? ''} />
        <ListRow label="Employee ID" value={user?.employee_id ?? '—'} />
        <ListRow label="Company" value={company?.name ?? '—'} />
        <ListRow
          label="Hire date"
          value={user?.hire_date ? formatDate(user.hire_date) : '—'}
          last={user?.hourly_rate == null}
        />
        {user?.hourly_rate != null && (
          <ListRow label="Hourly rate" value={`$${user.hourly_rate.toFixed(2)}`} last />
        )}
      </View>

      {user?.skills && user.skills.length > 0 && (
        <>
          <SectionHeader title="Skills" />
          <View style={styles.skillsRow}>
            {user.skills.map((skill) => (
              <Badge key={skill} label={skill} size="md" variant="info" />
            ))}
          </View>
        </>
      )}

      <SectionHeader title="Settings" />
      <View style={styles.group}>
        <ListRow
          icon="person-outline"
          label="Edit profile"
          showChevron
          onPress={() => router.push('/(staff)/profile/edit')}
        />
        <ListRow
          icon="notifications-outline"
          label="Notifications"
          showChevron
          onPress={() => router.push('/(staff)/profile/notifications')}
        />
        <ListRow
          icon="calendar-outline"
          label="Availability"
          showChevron
          onPress={() => router.push('/(staff)/profile/availability')}
        />
        <ListRow
          icon="help-circle-outline"
          label="Get help"
          showChevron
          last
          onPress={() => router.push('/(staff)/profile/help')}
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
  name: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.text.primary,
    marginTop: 14,
  },
  position: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: 3,
  },
  group: { marginBottom: spacing.xxl },
  skillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.xxl,
  },
  signOut: { marginTop: 4 },
});
