import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, View, Text, ScrollView } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { StatCard } from '@/components/ui/StatCard';
import { ShiftCard } from '@/components/ui/ShiftCard';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { LoadingSpinner } from '@/components/ui/EmptyState';
import { FadeIn } from '@/components/ui/FadeIn';
import { PressableScale } from '@/components/ui/PressableScale';
import { useAuthStore } from '@/stores/authStore';
import { shiftService } from '@/services/shiftService';
import { notificationService } from '@/services/notificationService';
import { DashboardStats, Shift, Notification } from '@/types';
import { SALON_SHIFT_CATEGORIES } from '@/data/salon';
import { colors, fonts, spacing, borderRadius } from '@/theme';
import { formatPercentage } from '@/utils/format';

export default function AdminDashboard() {
  const { user, company } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');

  const loadData = useCallback(async () => {
    if (!company) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [statsData, shiftsData, notifData] = await Promise.all([
        shiftService.getDashboardStats(company.id),
        shiftService.getUpcomingShifts(company.id, 5),
        notificationService.getNotifications(user?.id ?? ''),
      ]);
      setStats(statsData);
      setShifts(shiftsData);
      setNotifications(notifData);
    } catch (e) {
      console.warn('Admin dashboard load failed:', e);
    } finally {
      setLoading(false);
    }
  }, [company, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      if (!company || !user) return;
      void notificationService.getNotifications(user.id).then(setNotifications);
    }, [company, user])
  );

  if (!company) {
    return (
      <ScreenContainer scrollable={false}>
        <View style={styles.pad}>
          <Text style={styles.emptyTitle}>Workspace not ready</Text>
          <Text style={styles.emptyBody}>
            Your account is signed in, but no company is linked yet. Sign out and create a workspace
            again, or contact support.
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  if (loading)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingSpinner />
      </ScreenContainer>
    );

  const unreadCount = notificationService.getUnreadCount(notifications);
  const filtered =
    category === 'all'
      ? shifts
      : shifts.filter((s) => {
          const hay = `${s.title} ${s.description ?? ''} ${s.notes ?? ''} ${s.location ?? ''}`.toLowerCase();
          if (category === 'cut') return /cut|fade|trim|barber/.test(hay);
          if (category === 'color') return /color|highlight|balayage|toner/.test(hay);
          if (category === 'style') return /style|blow|updo|bridal/.test(hay);
          if (category === 'front') return /front|reception|desk|check.?in/.test(hay);
          return hay.includes(category);
        });

  return (
    <ScreenContainer onRefresh={loadData} padding={false}>
      <View style={styles.pad}>
        <GlassHeader
          title="Salon floor"
          searchPlaceholder="Search shifts by day or service…"
          showNotification
          notificationCount={unreadCount}
          onNotificationPress={() => router.push('/notifications')}
          onSearchPress={() => router.push('/(admin)/shifts')}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categories}
      >
        {SALON_SHIFT_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <PressableScale
              key={cat.id}
              onPress={() => setCategory(cat.id)}
              style={styles.categoryItem}
              scaleTo={0.92}
            >
              <View style={[styles.categoryIcon, active && styles.categoryIconActive]}>
                <Ionicons
                  name={cat.icon}
                  size={22}
                  color={active ? colors.primary : colors.grey400}
                />
              </View>
              <Text style={[styles.categoryLabel, active && styles.categoryLabelActive]}>
                {cat.label}
              </Text>
              {active && <View style={styles.categoryUnderline} />}
            </PressableScale>
          );
        })}
      </ScrollView>

      <View style={styles.pad}>
        <FadeIn>
          <View style={styles.statsGrid}>
            <StatCard title="Team" value={stats?.totalStaff ?? 0} icon="people-outline" />
            <StatCard title="Live now" value={stats?.activeShifts ?? 0} icon="radio-outline" />
            <StatCard title="Upcoming" value={stats?.upcomingShifts ?? 0} icon="calendar-outline" />
            <StatCard
              title="Attendance"
              value={formatPercentage(stats?.attendanceRate ?? 0)}
              icon="checkmark-circle-outline"
            />
          </View>
        </FadeIn>

        {stats != null && stats.pendingRequests > 0 && (
          <FadeIn delay={60}>
            <PressableScale
              onPress={() => router.push('/(admin)/staff')}
              style={styles.alertCard}
            >
              <View style={styles.alertIcon}>
                <Ionicons name="mail-unread" size={18} color={colors.white} />
              </View>
              <View style={styles.alertText}>
                <Text style={styles.alertTitle}>
                  {stats.pendingRequests} request{stats.pendingRequests > 1 ? 's' : ''} waiting
                </Text>
                <Text style={styles.alertSub}>Time off and shift swaps</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.grey300} />
            </PressableScale>
          </FadeIn>
        )}

        <FadeIn delay={100}>
          <SectionHeader
            title="Upcoming shifts"
            action="Show all"
            onAction={() => router.push('/(admin)/shifts')}
          />
          {filtered.map((shift, i) => (
            <FadeIn key={shift.id} delay={120 + i * 40}>
              <ShiftCard shift={shift} />
            </FadeIn>
          ))}
        </FadeIn>

        <FadeIn delay={200}>
          <SectionHeader title="Inspiration for your team" />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.inspireRow}
          >
            <PressableScale
              style={styles.inspireCard}
              onPress={() => router.push('/(admin)/analytics')}
            >
              <View style={[styles.inspireMedia, { backgroundColor: '#E8F2FF' }]}>
                <Ionicons name="sparkles" size={28} color={colors.primary} />
              </View>
              <Text style={styles.inspireTitle}>AI Schedule</Text>
              <Text style={styles.inspireSub}>Fill open shifts smarter</Text>
            </PressableScale>
            <PressableScale
              style={styles.inspireCard}
              onPress={() => router.push('/(admin)/analytics')}
            >
              <View style={[styles.inspireMedia, { backgroundColor: '#EAF7EE' }]}>
                <Ionicons name="trending-up" size={28} color={colors.success} />
              </View>
              <Text style={styles.inspireTitle}>Performance</Text>
              <Text style={styles.inspireSub}>See who's thriving</Text>
            </PressableScale>
            <PressableScale
              style={styles.inspireCard}
              onPress={() => router.push('/(admin)/staff')}
            >
              <View style={[styles.inspireMedia, { backgroundColor: '#FFF4E8' }]}>
                <Ionicons name="people" size={28} color={colors.warning} />
              </View>
              <Text style={styles.inspireTitle}>Your team</Text>
              <Text style={styles.inspireSub}>Manage people</Text>
            </PressableScale>
          </ScrollView>
        </FadeIn>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingHorizontal: spacing.xl,
  },
  categories: {
    paddingHorizontal: spacing.xl,
    gap: 18,
    paddingBottom: 8,
    marginBottom: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.grey100,
  },
  categoryItem: {
    alignItems: 'center',
    minWidth: 64,
    paddingBottom: 12,
  },
  categoryIcon: {
    marginBottom: 6,
  },
  categoryIconActive: {},
  categoryLabel: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.grey400,
  },
  categoryLabelActive: {
    fontFamily: fonts.semiBold,
    color: colors.grey700,
  },
  categoryUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 8,
    right: 8,
    height: 2,
    backgroundColor: colors.grey700,
    borderRadius: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: spacing.xxl,
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.md,
    padding: 14,
    marginBottom: spacing.xxl,
  },
  alertIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertText: { flex: 1 },
  alertTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  alertSub: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 1,
  },
  inspireRow: {
    gap: 14,
    paddingBottom: 8,
  },
  inspireCard: {
    width: 160,
  },
  inspireMedia: {
    height: 120,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  inspireTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  inspireSub: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 2,
  },
  emptyTitle: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.text.primary,
    marginTop: 40,
  },
  emptyBody: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text.secondary,
    marginTop: 8,
    lineHeight: 22,
  },
});
