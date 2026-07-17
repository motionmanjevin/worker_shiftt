import React, { useMemo, useState } from 'react';
import { StyleSheet, View, Text, ScrollView, Pressable } from 'react-native';
import { AttendanceMapEntry, Profile } from '@/types';
import { colors, fonts, spacing, borderRadius } from '@/theme';
import { formatTime } from '@/utils/format';

const DAY_START_H = 6;
const DAY_END_H = 22;
const SPAN_H = DAY_END_H - DAY_START_H;

function hourOffset(iso?: string): number | null {
  if (!iso) return null;
  const d = new Date(iso);
  const h = d.getHours() + d.getMinutes() / 60;
  return Math.max(0, Math.min(SPAN_H, h - DAY_START_H));
}

function formatDuration(mins?: number): string {
  if (mins == null || mins < 0) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

interface AttendanceMapProps {
  staff: Profile[];
  entries: AttendanceMapEntry[];
  dayKeys: string[];
}

export function AttendanceMap({ staff, entries, dayKeys }: AttendanceMapProps) {
  const [selectedDay, setSelectedDay] = useState(dayKeys[dayKeys.length - 1] ?? '');

  const dayEntries = useMemo(
    () => entries.filter((e) => e.date === selectedDay),
    [entries, selectedDay]
  );

  const byStaff = useMemo(() => {
    const map: Record<string, AttendanceMapEntry[]> = {};
    for (const e of dayEntries) {
      (map[e.staff_id] ??= []).push(e);
    }
    return map;
  }, [dayEntries]);

  const hoursLabel = useMemo(() => {
    const labels: number[] = [];
    for (let h = DAY_START_H; h <= DAY_END_H; h += 2) labels.push(h);
    return labels;
  }, []);

  const presentCount = staff.filter((s) => (byStaff[s.id] ?? []).length > 0).length;

  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayStrip}>
        {dayKeys.map((d) => {
          const dt = new Date(`${d}T12:00:00`);
          const weekday = dt.toLocaleDateString(undefined, { weekday: 'short' });
          const dayNum = dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
          const active = d === selectedDay;
          return (
            <Pressable
              key={d}
              onPress={() => setSelectedDay(d)}
              style={[styles.dayChip, active && styles.dayChipActive]}
            >
              <Text style={[styles.dayWeekday, active && styles.dayTextActive]}>{weekday}</Text>
              <Text style={[styles.dayNum, active && styles.dayTextActive]}>{dayNum}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.summaryRow}>
        <Text style={styles.summaryText}>
          {presentCount} of {staff.length} on floor
        </Text>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendSwatch, { backgroundColor: colors.primary }]} />
            <Text style={styles.legendText}>Shift</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendSwatch, { backgroundColor: colors.success }]} />
            <Text style={styles.legendText}>Live</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendSwatch, { backgroundColor: colors.warning }]} />
            <Text style={styles.legendText}>Late</Text>
          </View>
        </View>
      </View>

      <View style={styles.axis}>
        {hoursLabel.map((h) => (
          <Text key={h} style={styles.axisLabel}>
            {h > 12 ? `${h - 12}p` : h === 12 ? '12p' : `${h}a`}
          </Text>
        ))}
      </View>

      {staff.length === 0 ? (
        <Text style={styles.empty}>No staff to map yet.</Text>
      ) : (
        staff.map((s) => {
          const rows = byStaff[s.id] ?? [];
          const primary = rows[0];
          const live = primary && !primary.clock_out;
          const duration = primary?.duration_minutes;

          return (
            <View key={s.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardTitleBlock}>
                  <Text style={styles.name} numberOfLines={1}>
                    {s.full_name}
                  </Text>
                  <Text style={styles.role} numberOfLines={1}>
                    {s.position || s.department || 'Staff'}
                  </Text>
                </View>
                <View style={styles.timeBlock}>
                  {primary?.clock_in ? (
                    <>
                      <Text style={styles.timeRange}>
                        {formatTime(primary.clock_in)}
                        {primary.clock_out ? ` – ${formatTime(primary.clock_out)}` : ' · live'}
                      </Text>
                      {!!duration && (
                        <Text style={[styles.duration, live && styles.durationLive]}>
                          {formatDuration(duration)}
                        </Text>
                      )}
                    </>
                  ) : (
                    <Text style={styles.absentLabel}>Off / no punch</Text>
                  )}
                </View>
              </View>

              <View style={styles.track}>
                {hoursLabel.map((h) => (
                  <View
                    key={`grid-${h}`}
                    style={[styles.gridLine, { left: `${((h - DAY_START_H) / SPAN_H) * 100}%` as `${number}%` }]}
                  />
                ))}
                {rows.length === 0 ? (
                  <View style={styles.absentMark} />
                ) : (
                  rows.map((e, i) => {
                    const start = hourOffset(e.clock_in);
                    const end = e.clock_out
                      ? hourOffset(e.clock_out)
                      : hourOffset(new Date().toISOString());
                    if (start == null || end == null) return null;
                    const leftPct = (start / SPAN_H) * 100;
                    const widthPct = (Math.max(0.5, end - start) / SPAN_H) * 100;
                    const isLive = !e.clock_out;
                    const late = (e.late_minutes ?? 0) > 5;
                    return (
                      <View
                        key={`${e.staff_id}-${i}`}
                        style={[
                          styles.bar,
                          {
                            left: `${leftPct}%` as `${number}%`,
                            width: `${widthPct}%` as `${number}%`,
                            backgroundColor: late
                              ? colors.warning
                              : isLive
                                ? colors.success
                                : colors.primary,
                          },
                        ]}
                      />
                    );
                  })
                )}
              </View>
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: spacing.sm },
  dayStrip: {
    gap: 10,
    paddingBottom: spacing.md,
  },
  dayChip: {
    minWidth: 76,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    backgroundColor: colors.offWhite,
    alignItems: 'center',
  },
  dayChipActive: { backgroundColor: colors.grey700 },
  dayWeekday: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text.secondary,
  },
  dayNum: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.text.primary,
    marginTop: 2,
  },
  dayTextActive: { color: colors.white },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
    gap: 12,
  },
  summaryText: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendSwatch: { width: 12, height: 12, borderRadius: 3 },
  legendText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text.secondary,
  },
  axis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  axisLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  card: {
    backgroundColor: colors.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: spacing.md,
  },
  cardTitleBlock: { flex: 1, minWidth: 0 },
  name: {
    fontFamily: fonts.semiBold,
    fontSize: 17,
    color: colors.text.primary,
  },
  role: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 2,
  },
  timeBlock: { alignItems: 'flex-end' },
  timeRange: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.text.primary,
  },
  duration: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.primary,
    marginTop: 2,
  },
  durationLive: { color: colors.success },
  absentLabel: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text.tertiary,
  },
  track: {
    height: 44,
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
    position: 'relative',
  },
  gridLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: colors.grey200,
  },
  bar: {
    position: 'absolute',
    top: 8,
    bottom: 8,
    borderRadius: 8,
    minWidth: 8,
  },
  absentMark: {
    position: 'absolute',
    left: '42%',
    right: '42%',
    top: 20,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.grey200,
  },
  empty: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text.secondary,
    paddingVertical: spacing.xl,
  },
});
