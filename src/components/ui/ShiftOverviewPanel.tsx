import React from 'react';
import { StyleSheet, View, Text, Modal, ScrollView, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { GlassButton } from '@/components/ui/GlassButton';
import { LoadingSpinner, EmptyState } from '@/components/ui/EmptyState';
import { ShiftOverview, ShiftAssigneeOverview, JobStatus } from '@/types';
import { colors, fonts, spacing, borderRadius } from '@/theme';
import { formatShiftDate, formatTime, formatPercentage } from '@/utils/format';

interface ShiftOverviewPanelProps {
  visible: boolean;
  overview: ShiftOverview | null;
  loading?: boolean;
  onClose: () => void;
  onEdit: () => void;
}

function scoreColor(score: number) {
  if (score >= 0.85) return colors.success;
  if (score >= 0.65) return colors.warning;
  return colors.error;
}

function taskBadgeVariant(status: JobStatus): 'success' | 'info' | 'default' | 'warning' {
  if (status === 'completed') return 'success';
  if (status === 'in_progress') return 'info';
  if (status === 'skipped') return 'warning';
  return 'default';
}

function AssigneeCard({ a }: { a: ShiftAssigneeOverview }) {
  const name = a.staff?.full_name ?? 'Staff';
  const pct = Math.round(a.completion_rate * 100);

  return (
    <View style={styles.assigneeCard}>
      <View style={styles.assigneeHeader}>
        <Avatar name={name} size={44} />
        <View style={styles.assigneeMeta}>
          <Text style={styles.assigneeName}>{name}</Text>
          <Text style={styles.activity}>{a.activity_summary}</Text>
        </View>
        <Text style={[styles.overallScore, { color: scoreColor(a.overall_score) }]}>
          {Math.round(a.overall_score * 100)}
        </Text>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${pct}%` }]} />
      </View>
      <Text style={styles.progressLabel}>
        {a.tasks_completed}/{a.tasks_total} tasks · {formatPercentage(a.completion_rate)}
      </Text>

      <View style={styles.scoreRow}>
        <View style={styles.scoreChip}>
          <Text style={styles.scoreChipLabel}>Punctual</Text>
          <Text style={styles.scoreChipValue}>{Math.round(a.punctuality_score * 100)}</Text>
        </View>
        <View style={styles.scoreChip}>
          <Text style={styles.scoreChipLabel}>Quality</Text>
          <Text style={styles.scoreChipValue}>{Math.round(a.quality_score * 100)}</Text>
        </View>
        <View style={styles.scoreChip}>
          <Text style={styles.scoreChipLabel}>Status</Text>
          <Text style={styles.scoreChipValue} numberOfLines={1}>
            {a.assignment_status.replace('_', ' ')}
          </Text>
        </View>
      </View>

      {(a.clock_in || a.clock_out) && (
        <Text style={styles.clockLine}>
          {a.clock_in ? `In ${formatTime(a.clock_in)}` : 'Not clocked in'}
          {a.clock_out ? ` · Out ${formatTime(a.clock_out)}` : a.clock_in ? ' · Still on floor' : ''}
        </Text>
      )}

      {a.tasks.length > 0 && (
        <View style={styles.taskList}>
          {a.tasks.map((t) => (
            <View key={t.id} style={styles.taskRow}>
              <Text style={styles.taskTitle} numberOfLines={1}>
                {t.title}
              </Text>
              <Badge label={t.status.replace('_', ' ')} variant={taskBadgeVariant(t.status)} />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export function ShiftOverviewPanel({
  visible,
  overview,
  loading,
  onClose,
  onEdit,
}: ShiftOverviewPanelProps) {
  const shift = overview?.shift;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.sheet}>
        <View style={styles.sheetHeader}>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={24} color={colors.grey700} />
          </Pressable>
          <Text style={styles.sheetTitle}>Shift overview</Text>
          <View style={{ width: 24 }} />
        </View>

        {loading ? (
          <LoadingSpinner />
        ) : !overview || !shift ? (
          <EmptyState
            icon="people-outline"
            title="No overview"
            description="Could not load assignee activity for this shift."
          />
        ) : (
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.shiftTitle}>{shift.title}</Text>
            <Text style={styles.shiftWhen}>
              {formatShiftDate(shift.start_time)} · {formatTime(shift.start_time)} –{' '}
              {formatTime(shift.end_time)}
            </Text>
            {!!shift.location && <Text style={styles.shiftLoc}>{shift.location}</Text>}

            <View style={styles.totalsRow}>
              <View style={styles.totalCell}>
                <Text style={styles.totalValue}>{overview.totals.assignees}</Text>
                <Text style={styles.totalLabel}>Assignees</Text>
              </View>
              <View style={styles.totalCell}>
                <Text style={styles.totalValue}>
                  {overview.totals.tasks_completed}/{overview.totals.tasks_total}
                </Text>
                <Text style={styles.totalLabel}>Tasks done</Text>
              </View>
              <View style={styles.totalCell}>
                <Text style={styles.totalValue}>{overview.totals.clocked_in}</Text>
                <Text style={styles.totalLabel}>On floor</Text>
              </View>
            </View>

            <Text style={styles.sectionLabel}>Assignee map</Text>
            {overview.assignees.length === 0 ? (
              <Text style={styles.emptyAssignees}>No one assigned yet. Edit the shift to add staff.</Text>
            ) : (
              overview.assignees.map((a) => <AssigneeCard key={a.assignment_id} a={a} />)
            )}

            <GlassButton title="Edit shift" onPress={onEdit} fullWidth variant="dark" style={{ marginTop: 8 }} />
            <GlassButton title="Close" onPress={onClose} fullWidth variant="ghost" style={{ marginTop: 8 }} />
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.offWhite },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  sheetTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 17,
    color: colors.text.primary,
  },
  content: {
    padding: spacing.xl,
    paddingBottom: spacing.huge,
  },
  shiftTitle: {
    fontFamily: fonts.bold,
    fontSize: 24,
    color: colors.text.primary,
    marginBottom: 4,
  },
  shiftWhen: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.text.secondary,
  },
  shiftLoc: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  totalsRow: {
    flexDirection: 'row',
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingVertical: spacing.lg,
  },
  totalCell: { flex: 1, alignItems: 'center' },
  totalValue: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.text.primary,
  },
  totalLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 2,
  },
  sectionLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  emptyAssignees: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  assigneeCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  assigneeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  assigneeMeta: { flex: 1 },
  assigneeName: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  activity: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 2,
  },
  overallScore: {
    fontFamily: fonts.bold,
    fontSize: 22,
  },
  progressTrack: {
    height: 6,
    backgroundColor: colors.grey100,
    borderRadius: 3,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  progressLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 6,
  },
  scoreRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  scoreChip: {
    flex: 1,
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  scoreChipLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.text.tertiary,
  },
  scoreChipValue: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.text.primary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  clockLine: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: spacing.sm,
  },
  taskList: {
    marginTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.separator,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  taskTitle: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.primary,
  },
});
