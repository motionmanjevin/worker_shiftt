import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { colors, borderRadius, fonts } from '@/theme';

interface BadgeProps {
  label: string;
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
  size?: 'sm' | 'md';
  dot?: boolean;
}

const variantColors = {
  default: { bg: colors.offWhite, text: colors.grey600, dot: colors.grey300 },
  success: { bg: colors.successLight, text: colors.success, dot: colors.success },
  warning: { bg: colors.warningLight, text: colors.warning, dot: colors.warning },
  error: { bg: colors.errorLight, text: colors.error, dot: colors.error },
  info: { bg: colors.infoLight, text: colors.primary, dot: colors.primary },
};

export function Badge({ label, variant = 'default', size = 'sm', dot }: BadgeProps) {
  const v = variantColors[variant];

  if (dot) {
    return (
      <View style={styles.dotRow}>
        <View style={[styles.dot, { backgroundColor: v.dot }]} />
        <Text style={styles.dotText}>{label}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.badge, { backgroundColor: v.bg }, size === 'md' && styles.md]}>
      <Text style={[styles.text, { color: v.text }, size === 'md' && styles.mdText]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  md: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  text: {
    fontFamily: fonts.medium,
    fontSize: 12,
    textTransform: 'capitalize',
  },
  mdText: {
    fontSize: 13,
  },
  dotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text.secondary,
    textTransform: 'capitalize',
  },
});
