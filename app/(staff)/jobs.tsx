import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader, ChipRow } from '@/components/ui/GlassHeader';
import { GlassButton } from '@/components/ui/GlassButton';
import { LoadingSpinner, EmptyState } from '@/components/ui/EmptyState';
import { FadeIn } from '@/components/ui/FadeIn';
import { useAuthStore } from '@/stores/authStore';
import { jobService } from '@/services/jobService';
import { JobAssignment } from '@/types';
import { colors, fonts, spacing, borderRadius } from '@/theme';
import { formatDuration } from '@/utils/format';

type Filter = 'todo' | 'done';

export default function StaffJobsScreen() {
  const { user } = useAuthStore();
  const [jobs, setJobs] = useState<JobAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('todo');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const data = await jobService.getStaffJobAssignments(user.id);
      setJobs(data);
    } catch (e) {
      console.warn('Staff jobs load failed', e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusUpdate = async (id: string, status: 'in_progress' | 'completed') => {
    setActionError('');
    setBusyId(id);
    try {
      await jobService.updateJobStatus(id, status);
      await loadData();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not update task.');
    } finally {
      setBusyId(null);
    }
  };

  const doneCount = jobs.filter((j) => j.status === 'completed').length;
  const filtered = jobs.filter((j) =>
    filter === 'done' ? j.status === 'completed' : j.status !== 'completed'
  );

  if (loading)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingSpinner />
      </ScreenContainer>
    );

  return (
    <ScreenContainer onRefresh={loadData}>
      <GlassHeader title="Tasks" />

      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>
            {doneCount} of {jobs.length} completed
          </Text>
          <Text style={styles.summaryPct}>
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
      </View>

      <View style={styles.chipWrap}>
        <ChipRow<Filter>
          options={[
            { value: 'todo', label: 'To do' },
            { value: 'done', label: 'Completed' },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </View>

      {actionError ? <Text style={styles.actionError}>{actionError}</Text> : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon={filter === 'done' ? 'checkmark-done-outline' : 'checkmark-circle-outline'}
          title={filter === 'done' ? 'Nothing completed yet' : 'All done'}
          description={
            filter === 'done'
              ? 'Completed tasks will appear here.'
              : 'Tasks assigned during your shift will appear here.'
          }
        />
      ) : (
        filtered.map((ja, i) => (
          <FadeIn key={ja.id} delay={i * 40}>
            <View style={styles.jobCard}>
              <View style={styles.jobRow}>
                <Ionicons
                  name={
                    ja.status === 'completed'
                      ? 'checkmark-circle'
                      : ja.status === 'in_progress'
                      ? 'play-circle'
                      : 'ellipse-outline'
                  }
                  size={26}
                  color={
                    ja.status === 'completed'
                      ? colors.success
                      : ja.status === 'in_progress'
                      ? colors.primary
                      : colors.grey300
                  }
                />
                <View style={styles.jobInfo}>
                  <Text style={styles.jobTitle}>{ja.job?.title}</Text>
                  <Text style={styles.jobMeta} numberOfLines={1}>
                    {[
                      ja.job?.category,
                      ja.job?.estimated_duration
                        ? `~${formatDuration(ja.job.estimated_duration)}`
                        : null,
                      ja.quality_score
                        ? `Quality ${Math.round(ja.quality_score * 100)}%`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
                {ja.status === 'pending' && (
                  <GlassButton
                    title="Start"
                    onPress={() => handleStatusUpdate(ja.id, 'in_progress')}
                    loading={busyId === ja.id}
                    size="sm"
                    variant="dark"
                  />
                )}
                {ja.status === 'in_progress' && (
                  <GlassButton
                    title="Done"
                    onPress={() => handleStatusUpdate(ja.id, 'completed')}
                    loading={busyId === ja.id}
                    variant="outline"
                    size="sm"
                  />
                )}
              </View>
              {ja.job?.description && ja.status !== 'completed' && (
                <Text style={styles.jobDesc}>{ja.job.description}</Text>
              )}
            </View>
          </FadeIn>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.md,
    padding: 16,
    marginBottom: spacing.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  summaryText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
  },
  summaryPct: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.text.primary,
  },
  progressTrack: {
    height: 4,
    backgroundColor: colors.grey100,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  chipWrap: { marginBottom: spacing.lg },
  actionError: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.error,
    marginBottom: 12,
  },
  jobCard: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  jobRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  jobInfo: { flex: 1 },
  jobTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  jobMeta: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 2,
  },
  jobDesc: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.tertiary,
    marginTop: 10,
    marginLeft: 38,
    lineHeight: 18,
  },
});
