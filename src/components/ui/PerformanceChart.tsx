import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { colors, fonts, borderRadius } from '@/theme';
import { formatPercentage } from '@/utils/format';

interface PerformanceBarProps {
  label: string;
  value: number;
}

function PerformanceBar({ label, value }: PerformanceBarProps) {
  return (
    <View style={styles.barContainer}>
      <View style={styles.barHeader}>
        <Text style={styles.barLabel}>{label}</Text>
        <Text style={styles.barValue}>{formatPercentage(value)}</Text>
      </View>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${Math.min(value * 100, 100)}%` }]} />
      </View>
    </View>
  );
}

interface PerformanceOverviewProps {
  overallScore: number;
  punctualityScore: number;
  taskCompletionRate: number;
  qualityScore: number;
  efficiencyScore: number;
}

export function PerformanceOverview({
  overallScore,
  punctualityScore,
  taskCompletionRate,
  qualityScore,
  efficiencyScore,
}: PerformanceOverviewProps) {
  return (
    <View style={styles.card}>
      <View style={styles.scoreSection}>
        <Text style={styles.scoreValue}>{Math.round(overallScore * 100)}</Text>
        <Text style={styles.scoreLabel}>Overall score</Text>
      </View>
      <View style={styles.divider} />
      <View style={styles.bars}>
        <PerformanceBar label="Punctuality" value={punctualityScore} />
        <PerformanceBar label="Task completion" value={taskCompletionRate} />
        <PerformanceBar label="Quality" value={qualityScore} />
        <PerformanceBar label="Efficiency" value={efficiencyScore} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.md,
    padding: 20,
  },
  scoreSection: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  scoreValue: {
    fontFamily: fonts.extraBold,
    fontSize: 56,
    letterSpacing: -1.5,
    color: colors.text.primary,
    lineHeight: 62,
  },
  scoreLabel: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
    marginVertical: 18,
  },
  bars: {
    gap: 14,
  },
  barContainer: {
    gap: 6,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  barLabel: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
  },
  barValue: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.text.primary,
  },
  barTrack: {
    height: 4,
    backgroundColor: colors.grey100,
    borderRadius: 2,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
});
