import React from 'react';
import { StyleSheet, View, StyleProp, ViewStyle } from 'react-native';
import { colors, borderRadius, shadows } from '@/theme';
import { PressableScale } from './PressableScale';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
  onPress?: () => void;
  noPadding?: boolean;
  elevated?: boolean;
}

/** Airbnb listing-style card: solid white, soft border, optional elevation */
export function GlassCard({
  children,
  style,
  onPress,
  noPadding,
  elevated = false,
}: GlassCardProps) {
  const card = (
    <View style={[styles.card, elevated && styles.elevated, !noPadding && styles.padding, style]}>
      {children}
    </View>
  );

  if (onPress) {
    return <PressableScale onPress={onPress}>{card}</PressableScale>;
  }

  return card;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.grey100,
    overflow: 'hidden',
  },
  elevated: {
    borderColor: 'transparent',
    ...shadows.md,
  },
  padding: {
    padding: 16,
  },
});
