import React from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '@/theme';

interface ListRowProps {
  label: string;
  subtitle?: string;
  value?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  onPress?: () => void;
  showChevron?: boolean;
  last?: boolean;
  left?: React.ReactNode;
  right?: React.ReactNode;
}

export function ListRow({
  label,
  subtitle,
  value,
  icon,
  iconColor = colors.grey700,
  onPress,
  showChevron,
  last,
  left,
  right,
}: ListRowProps) {
  const content = (
    <>
      <View style={styles.row}>
        {left}
        {icon && (
          <View style={styles.iconWrap}>
            <Ionicons name={icon} size={22} color={iconColor} />
          </View>
        )}
        <View style={styles.textCol}>
          <Text style={styles.label} numberOfLines={1}>
            {label}
          </Text>
          {subtitle && (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
        {value && (
          <Text style={styles.value} numberOfLines={1}>
            {value}
          </Text>
        )}
        {right}
        {showChevron && <Ionicons name="chevron-forward" size={18} color={colors.grey300} />}
      </View>
      {!last && <View style={[styles.separator, icon || left ? styles.separatorInset : null]} />}
    </>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [pressed && styles.pressed]}>
        {content}
      </Pressable>
    );
  }

  return <View>{content}</View>;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 4,
    gap: 14,
    minHeight: 56,
  },
  iconWrap: {
    width: 28,
    alignItems: 'center',
  },
  textCol: {
    flex: 1,
  },
  label: {
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text.primary,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 2,
  },
  value: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text.secondary,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
  },
  separatorInset: {
    marginLeft: 46,
  },
  pressed: {
    backgroundColor: colors.offWhite,
  },
});
