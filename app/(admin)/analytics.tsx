import React, { useEffect, useState, useCallback, useRef } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer, ScreenScrollRef } from '@/components/layout/ScreenContainer';
import { GlassHeader, ChipRow } from '@/components/ui/GlassHeader';
import { GlassButton } from '@/components/ui/GlassButton';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { PerformanceOverview } from '@/components/ui/PerformanceChart';
import { AttendanceMap } from '@/components/ui/AttendanceMap';
import { LoadingSpinner } from '@/components/ui/EmptyState';
import { FadeIn } from '@/components/ui/FadeIn';
import { useAuthStore } from '@/stores/authStore';
import { performanceService } from '@/services/performanceService';
import { scheduleOptimizer } from '@/services/scheduleOptimizer';
import { shiftService } from '@/services/shiftService';
import { attendanceService } from '@/services/attendanceService';
import {
  PerformanceMetric,
  ScheduleRecommendationItem,
  AttendanceMapEntry,
  Profile,
} from '@/types';
import { colors, fonts, spacing, borderRadius } from '@/theme';
import { formatShiftDate, formatTime } from '@/utils/format';

type Tab = 'performance' | 'scheduling' | 'attendance';

export default function AdminInsightsScreen() {
  const { company } = useAuthStore();
  const scrollRef = useRef<ScreenScrollRef>(null);
  const [scoreY, setScoreY] = useState(0);
  const [tab, setTab] = useState<Tab>('performance');
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);
  const [selected, setSelected] = useState<PerformanceMetric | null>(null);
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState<ScheduleRecommendationItem[]>([]);
  const [optimizing, setOptimizing] = useState(false);
  const [applied, setApplied] = useState(false);
  const [attendEntries, setAttendEntries] = useState<AttendanceMapEntry[]>([]);
  const [attendStaff, setAttendStaff] = useState<Profile[]>([]);
  const [attendDays, setAttendDays] = useState<string[]>([]);

  const loadData = useCallback(async () => {
    if (!company) return;
    try {
      const [data, recs, attendance] = await Promise.all([
        performanceService.getPerformanceMetrics(company.id),
        scheduleOptimizer.optimizeForCompany(company.id),
        attendanceService.getCompanyAttendanceMap(company.id, 7),
      ]);
      setMetrics(data);
      if (data.length > 0) setSelected((prev) => prev ?? data[0]);
      setRecommendations(recs);
      setAttendEntries(attendance.entries);
      setAttendStaff(attendance.staff);
      setAttendDays(attendance.dayKeys);
    } catch (e) {
      console.warn('Insights load failed', e);
    } finally {
      setLoading(false);
    }
  }, [company]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectStaff = (metric: PerformanceMetric) => {
    setSelected(metric);
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: Math.max(0, scoreY - 12), animated: true });
    });
  };

  const handleOptimize = async () => {
    if (!company) return;
    setOptimizing(true);
    setApplied(false);
    try {
      const recs = await scheduleOptimizer.optimizeForCompany(company.id);
      setRecommendations(recs);
    } catch (e) {
      console.warn('Optimize failed', e);
    } finally {
      setOptimizing(false);
    }
  };

  const actionable = recommendations.filter((r) => r.kind === 'fill' || r.kind === 'backup');

  const handleApply = async () => {
    if (!company || !actionable.length) return;
    setOptimizing(true);
    try {
      await shiftService.applyRecommendations(
        actionable.map((r) => ({ shift_id: r.shift_id, staff_id: r.staff_id })),
        useAuthStore.getState().user?.id
      );
      setApplied(true);
      await loadData();
    } catch (e) {
      console.warn('Apply recommendations failed', e);
    } finally {
      setOptimizing(false);
    }
  };

  if (loading)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingSpinner />
      </ScreenContainer>
    );

  return (
    <ScreenContainer ref={scrollRef} onRefresh={loadData}>
      <GlassHeader title="Insights" />

      <View style={styles.chipWrap}>
        <ChipRow<Tab>
          options={[
            { value: 'performance', label: 'Performance', icon: 'trending-up-outline' },
            { value: 'scheduling', label: 'AI Schedule', icon: 'sparkles-outline' },
            { value: 'attendance', label: 'Attendance', icon: 'time-outline' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>

      {tab === 'performance' ? (
        <>
          {metrics.length === 0 ? (
            <View style={styles.emptyPerf}>
              <Ionicons name="trending-up-outline" size={36} color={colors.grey300} />
              <Text style={styles.emptyPerfTitle}>No performance yet</Text>
              <Text style={styles.emptyPerfText}>
                Scores appear after staff start and complete salon tasks on assigned shifts. Pull to
                refresh after a shift.
              </Text>
            </View>
          ) : (
            <>
              <View
                onLayout={(e) => setScoreY(e.nativeEvent.layout.y)}
                collapsable={false}
              >
                {selected && (
                  <FadeIn>
                    <SectionHeader title={selected.staff?.full_name ?? 'Staff'} />
                    <PerformanceOverview
                      overallScore={selected.overall_score ?? 0}
                      punctualityScore={selected.punctuality_score ?? 0}
                      taskCompletionRate={selected.task_completion_rate ?? 0}
                      qualityScore={selected.quality_score ?? 0}
                      efficiencyScore={selected.efficiency_score ?? 0}
                    />
                    {(selected.jobs_total ?? 0) > 0 && (
                      <Text style={styles.jobsMeta}>
                        {selected.jobs_completed}/{selected.jobs_total} tasks completed
                      </Text>
                    )}
                    {selected.ai_analysis && (
                      <View style={styles.analysisCard}>
                        <View style={styles.analysisHeader}>
                          <Ionicons name="sparkles" size={16} color={colors.primary} />
                          <Text style={styles.analysisTitle}>Analysis</Text>
                        </View>
                        <Text style={styles.analysisText}>{selected.ai_analysis}</Text>
                        {selected.ai_recommendations?.map((rec, i) => (
                          <Text key={i} style={styles.recText}>
                            · {rec}
                          </Text>
                        ))}
                      </View>
                    )}
                  </FadeIn>
                )}
              </View>

              <SectionHeader title="Team ranking" />
              {metrics.map((metric, index) => (
                <Pressable
                  key={metric.id}
                  style={[styles.metricRow, selected?.id === metric.id && styles.metricSelected]}
                  onPress={() => selectStaff(metric)}
                >
                  <Text style={styles.rank}>{index + 1}</Text>
                  <Avatar name={metric.staff?.full_name ?? 'S'} size={42} />
                  <View style={styles.metricInfo}>
                    <Text style={styles.metricName}>{metric.staff?.full_name}</Text>
                    <Text style={styles.metricDept}>
                      {metric.staff?.department ?? metric.staff?.position ?? 'Staff'}
                      {(metric.jobs_total ?? 0) > 0
                        ? ` · ${metric.jobs_completed}/${metric.jobs_total} tasks`
                        : ''}
                    </Text>
                  </View>
                  <Text style={styles.metricScore}>
                    {Math.round((metric.overall_score ?? 0) * 100)}
                  </Text>
                </Pressable>
              ))}
            </>
          )}
        </>
      ) : tab === 'scheduling' ? (
        <>
          <FadeIn>
            <View style={styles.optimizerCard}>
              <View style={styles.optimizerMedia}>
                <Ionicons name="sparkles" size={32} color={colors.primary} />
              </View>
              <Text style={styles.optimizerTitle}>Salon schedule optimizer</Text>
              <Text style={styles.optimizerDesc}>
                Suggests fills, standby coverage, and fit reviews for scheduled shifts — even when
                the roster is already assigned.
              </Text>
              <GlassButton
                title={optimizing ? 'Optimizing…' : 'Run optimization'}
                onPress={handleOptimize}
                loading={optimizing}
                fullWidth
                variant="dark"
                style={{ marginTop: 16 }}
              />
            </View>
          </FadeIn>

          {applied && (
            <View style={styles.appliedBanner}>
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text style={styles.appliedText}>Recommendations applied</Text>
            </View>
          )}

          <SectionHeader title={`Suggestions · ${recommendations.length}`} />
          {recommendations.map((rec, index) => (
            <FadeIn key={`${rec.kind}-${rec.staff_id}-${rec.shift_id}-${index}`} delay={index * 30}>
              <View style={styles.recCard}>
                <View style={styles.recHeader}>
                  <Text style={styles.recStaff}>{rec.staff_name}</Text>
                  <Badge
                    label={
                      rec.kind === 'fill'
                        ? 'Fill'
                        : rec.kind === 'backup'
                          ? 'Backup'
                          : 'Review'
                    }
                    variant={
                      rec.kind === 'fill' ? 'success' : rec.kind === 'backup' ? 'info' : 'default'
                    }
                  />
                </View>
                <Text style={styles.recShift}>{rec.shift_title}</Text>
                <Text style={styles.recTime}>
                  {formatShiftDate(rec.start_time)} · {formatTime(rec.start_time)} –{' '}
                  {formatTime(rec.end_time)}
                </Text>
                <Text style={styles.recReason}>
                  {Math.round(rec.confidence * 100)}% · {rec.reason}
                </Text>
              </View>
            </FadeIn>
          ))}

          {recommendations.length === 0 && !optimizing && (
            <Text style={styles.recReason}>
              No upcoming shifts found. Schedule salon shifts, then run optimization.
            </Text>
          )}

          {actionable.length > 0 && !applied && (
            <GlassButton
              title={`Apply ${actionable.length} fill/backup to shifts`}
              onPress={handleApply}
              loading={optimizing}
              fullWidth
              variant="dark"
              style={{ marginTop: 8 }}
            />
          )}
        </>
      ) : (
        <>
          <FadeIn>
            <Text style={styles.optimizerTitle}>Attendance map</Text>
            <Text style={styles.optimizerDesc}>
              Full-day clock-in / clock-out for each stylist. Pick a day, then scan who’s on the floor.
            </Text>
          </FadeIn>
          <View style={{ marginTop: spacing.xl }}>
            <AttendanceMap staff={attendStaff} entries={attendEntries} dayKeys={attendDays} />
          </View>
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  chipWrap: { marginBottom: spacing.xl },
  emptyPerf: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
  },
  emptyPerfTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 18,
    color: colors.text.primary,
    marginTop: spacing.md,
  },
  emptyPerfText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: spacing.sm,
    lineHeight: 20,
  },
  jobsMeta: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text.secondary,
    marginBottom: spacing.md,
  },
  analysisCard: {
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.md,
    padding: 16,
    marginTop: 12,
    marginBottom: spacing.xxl,
  },
  analysisHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  analysisTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.primary,
  },
  analysisText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 21,
  },
  recText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 8,
    lineHeight: 19,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  metricSelected: {
    backgroundColor: colors.offWhite,
    marginHorizontal: -8,
    paddingHorizontal: 8,
    borderRadius: borderRadius.sm,
    borderBottomColor: 'transparent',
  },
  rank: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.text.tertiary,
    width: 18,
    textAlign: 'center',
  },
  metricInfo: { flex: 1 },
  metricName: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  metricDept: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 1,
  },
  metricScore: {
    fontFamily: fonts.bold,
    fontSize: 18,
    letterSpacing: -0.3,
    color: colors.text.primary,
  },
  optimizerCard: {
    marginBottom: spacing.xl,
  },
  optimizerMedia: {
    height: 140,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  optimizerTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 18,
    color: colors.text.primary,
  },
  optimizerDesc: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: 4,
    lineHeight: 20,
  },
  appliedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.lg,
  },
  appliedText: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.success,
  },
  recCard: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  recHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  recStaff: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  recShift: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.primary,
  },
  recTime: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 2,
  },
  recReason: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 6,
  },
});
