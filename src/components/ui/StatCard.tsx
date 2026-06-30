import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, borderRadius } from '@/theme';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: keyof typeof Ionicons.glyphMap;
  trend?: { value: number; positive: boolean };
  color?: string;
}

export function StatCard({ title, value, icon, trend }: StatCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.iconRow}>
        <Ionicons name={icon} size={18} color={colors.grey400} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.title}>{title}</Text>
      {trend && (
        <Text style={[styles.trend, { color: trend.positive ? colors.success : colors.error }]}>
          {trend.positive ? '+' : '−'}
          {trend.value}%
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.md,
    padding: 16,
  },
  iconRow: {
    marginBottom: 12,
  },
  value: {
    fontFamily: fonts.bold,
    fontSize: 24,
    letterSpacing: -0.5,
    color: colors.text.primary,
  },
  title: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 2,
  },
  trend: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    marginTop: 6,
  },
});
