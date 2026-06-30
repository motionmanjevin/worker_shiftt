import React from 'react';
import {
  StyleSheet,
  Text,
  ActivityIndicator,
  ViewStyle,
  StyleProp,
  View,
} from 'react-native';
import { colors, borderRadius, fonts } from '@/theme';
import { PressableScale } from './PressableScale';

interface GlassButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
}

export function GlassButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  style,
  fullWidth = false,
}: GlassButtonProps) {
  const variantStyles = {
    primary: styles.primary,
    secondary: styles.secondary,
    outline: styles.outline,
    ghost: styles.ghost,
    danger: styles.danger,
    dark: styles.dark,
  };

  const textVariantStyles = {
    primary: styles.primaryText,
    secondary: styles.secondaryText,
    outline: styles.outlineText,
    ghost: styles.ghostText,
    danger: styles.dangerText,
    dark: styles.darkText,
  };

  const sizeStyles = { sm: styles.sm, md: styles.md, lg: styles.lg };
  const textSizeStyles = { sm: styles.smText, md: styles.mdText, lg: styles.lgText };

  const spinnerColor =
    variant === 'primary' || variant === 'dark'
      ? colors.white
      : variant === 'danger'
      ? colors.error
      : colors.primary;

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        variantStyles[variant],
        sizeStyles[size],
        fullWidth && styles.fullWidth,
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={spinnerColor} />
      ) : (
        <View style={styles.inner}>
          {icon}
          <Text style={[styles.text, textVariantStyles[variant], textSizeStyles[size]]}>
            {title}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primary: {
    backgroundColor: colors.primary,
  },
  secondary: {
    backgroundColor: colors.primaryMuted,
  },
  outline: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.grey700,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  danger: {
    backgroundColor: colors.errorLight,
  },
  dark: {
    backgroundColor: colors.grey700,
  },
  sm: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: borderRadius.sm,
  },
  md: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: borderRadius.sm,
  },
  lg: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: borderRadius.sm,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.4,
  },
  text: {
    fontFamily: fonts.semiBold,
  },
  smText: { fontSize: 13, lineHeight: 18 },
  mdText: { fontSize: 16, lineHeight: 21 },
  lgText: { fontSize: 16, lineHeight: 21 },
  primaryText: { color: colors.white },
  secondaryText: { color: colors.primary },
  outlineText: { color: colors.grey700 },
  ghostText: { color: colors.grey700 },
  dangerText: { color: colors.error },
  darkText: { color: colors.white },
});
