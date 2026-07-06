import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, View, Text, ImageBackground } from 'react-native';
import { router } from 'expo-router';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader, ChipRow } from '@/components/ui/GlassHeader';
import { GlassButton } from '@/components/ui/GlassButton';
import { ShiftCard } from '@/components/ui/ShiftCard';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { LoadingSpinner } from '@/components/ui/EmptyState';
import { useAuthStore } from '@/stores/authStore';
import { shiftService } from '@/services/shiftService';
import { jobService } from '@/services/jobService';
import { notificationService } from '@/services/notificationService';
import { ShiftAssignment, JobAssignment, Notification } from '@/types';
import { colors, fonts, spacing, borderRadius, shadows } from '@/theme';
import { formatTime } from '@/utils/format';
import { getTimeOfDayImage } from '@/utils/timeOfDay';

type Focus = 'today' | 'tasks' | 'upcoming';

export default function StaffHomeScreen() {
  const { user } = useAuthStore();
  const [assignments, setAssignments] = useState<ShiftAssignment[]>([]);
  const [jobs, setJobs] = useState<JobAssignment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [clockedIn, setClockedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [clockBusy, setClockBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [focus, setFocus] = useState<Focus>('today');

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [shiftData, jobData, notifData] = await Promise.all([
        shiftService.getStaffShifts(user.id),
        jobService.getStaffJobAssignments(user.id),
        notificationService.getNotifications(user.id),
      ]);
      setAssignments(shiftData);
      setJobs(jobData);
      setNotifications(notifData);
      setClockedIn(shiftData.some((a) => a.status === 'in_progress'));
    } catch (e) {
      console.warn('Staff home load failed', e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeShift = assignments.find(
    (a) => a.status === 'in_progress' || a.status === 'scheduled'
  );
  const openJobs = jobs.filter((j) => j.status === 'pending' || j.status === 'in_progress');
  const doneCount = jobs.filter((j) => j.status === 'completed').length;
  const unreadCount = notificationService.getUnreadCount(notifications);

  const handleClockAction = async () => {
    if (!activeShift || !user || clockBusy) return;
    setActionError('');
    setClockBusy(true);
    try {
      if (clockedIn) {
        await jobService.clockOut(activeShift.id, user.id);
        setClockedIn(false);
      } else {
        await jobService.clockIn(activeShift.id, user.id);
        setClockedIn(true);
      }
      await loadData();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Clock action failed.');
    } finally {
      setClockBusy(false);
    }
  };

  if (loading)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingSpinner />
      </ScreenContainer>
    );

  return (
    <ScreenContainer onRefresh={loadData}>
      <GlassHeader
        title={`Hi, ${user?.full_name?.split(' ')[0] ?? ''}`}
        subtitle={format(new Date(), 'EEEE, MMMM d')}
        showNotification
        notificationCount={unreadCount}
        onNotificationPress={() => router.push('/notifications')}
      />

      <View style={styles.chipWrap}>
        <ChipRow<Focus>
          options={[
            { value: 'today', label: 'Today', icon: 'sunny-outline' },
            { value: 'tasks', label: 'Tasks', icon: 'checkbox-outline' },
            { value: 'upcoming', label: 'Upcoming', icon: 'calendar-outline' },
          ]}
          value={focus}
          onChange={setFocus}
        />
      </View>

      {(focus === 'today' || focus === 'tasks') && activeShift?.shift && (
        <>
          <SectionHeader title={clockedIn ? 'Your shift' : 'Next up'} />
          <View style={styles.heroCard}>
            <ImageBackground
              source={getTimeOfDayImage(activeShift.shift.start_time)}
              style={styles.heroMedia}
              imageStyle={styles.heroMediaImage}
            >
              <LinearGradient
                colors={['rgba(0,0,0,0.12)', 'rgba(0,0,0,0.58)']}
                style={styles.heroOverlay}
              >
                <Text style={styles.heroTime}>{formatTime(activeShift.shift.start_time)}</Text>
                <Text style={styles.heroTimeEnd}>– {formatTime(activeShift.shift.end_time)}</Text>
                <View style={styles.livePill}>
                  <View style={[styles.liveDot, clockedIn && styles.liveDotOn]} />
                  <Text style={styles.liveText}>{clockedIn ? 'Clocked in' : 'Scheduled'}</Text>
                </View>
              </LinearGradient>
            </ImageBackground>
            <Text style={styles.heroTitle}>{activeShift.shift.title}</Text>
            {activeShift.shift.location && (
              <Text style={styles.heroMeta}>{activeShift.shift.location}</Text>
            )}
            <GlassButton
              title={clockedIn ? 'Clock out' : 'Clock in'}
              onPress={handleClockAction}
              loading={clockBusy}
              variant={clockedIn ? 'outline' : 'dark'}
              size="lg"
              fullWidth
              style={styles.clockBtn}
            />
            {actionError ? <Text style={styles.actionError}>{actionError}</Text> : null}
          </View>
        </>
      )}

      {(focus === 'today' || focus === 'tasks') && jobs.length > 0 && (
        <>
          <SectionHeader
            title="Tasks for this shift"
            action="Show all"
            onAction={() => router.push('/(staff)/jobs')}
          />
          <View style={styles.progressCard}>
            <View style={styles.progressRow}>
              <Text style={styles.progressText}>
                {doneCount} of {jobs.length} completed
              </Text>
              <Text style={styles.progressPct}>
                {jobs.length > 0 ? Math.round((doneCount / jobs.length) * 100) : 0}%
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${jobs.length > 0 ? (doneCount / jobs.length) * 100 : 0}%` },
                ]}
              />
            </View>
            {openJobs.slice(0, 3).map((ja) => (
              <View key={ja.id} style={styles.jobRow}>
                <Ionicons
                  name={ja.status === 'in_progress' ? 'play-circle' : 'ellipse-outline'}
                  size={22}
                  color={ja.status === 'in_progress' ? colors.primary : colors.grey300}
                />
                <View style={styles.jobInfo}>
                  <Text style={styles.jobTitle}>{ja.job?.title}</Text>
                  <Text style={styles.jobCategory}>{ja.job?.category}</Text>
                </View>
              </View>
            ))}
          </View>
        </>
      )}

      {(focus === 'today' || focus === 'upcoming') && (
        <>
          <SectionHeader
            title="Upcoming shifts"
            action="Show all"
            onAction={() => router.push('/(staff)/shifts')}
          />
          {assignments.slice(0, 4).map((a) =>
            a.shift ? <ShiftCard key={a.id} shift={a.shift} assignment={a} /> : null
          )}
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  chipWrap: {
    marginBottom: spacing.xl,
  },
  heroCard: {
    marginBottom: spacing.xxxl,
  },
  heroMedia: {
    height: 180,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    marginBottom: 12,
  },
  heroMediaImage: {
    borderRadius: borderRadius.md,
  },
  heroOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 20,
  },
  heroTime: {
    fontFamily: fonts.extraBold,
    fontSize: 36,
    letterSpacing: -1,
    color: colors.white,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  heroTimeEnd: {
    fontFamily: fonts.medium,
    fontSize: 18,
    color: 'rgba(255,255,255,0.88)',
    marginBottom: 8,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  livePill: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    ...shadows.sm,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.grey300,
  },
  liveDotOn: {
    backgroundColor: colors.success,
  },
  liveText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.grey700,
  },
  heroTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 18,
    color: colors.text.primary,
  },
  heroMeta: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: 3,
  },
  clockBtn: {
    marginTop: 14,
  },
  actionError: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.error,
    marginTop: 10,
  },
  progressCard: {
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.md,
    padding: 16,
    marginBottom: spacing.xxxl,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  progressText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
  },
  progressPct: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.text.primary,
  },
  progressTrack: {
    height: 4,
    backgroundColor: colors.grey100,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  jobRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  jobInfo: { flex: 1 },
  jobTitle: {
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.text.primary,
  },
  jobCategory: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 1,
  },
});
