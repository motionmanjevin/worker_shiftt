import React from 'react';
import { StyleSheet, View, Text, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, shadows, borderRadius } from '@/theme';
import { PressableScale } from './PressableScale';

interface GlassHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  showNotification?: boolean;
  notificationCount?: number;
  onNotificationPress?: () => void;
  searchPlaceholder?: string;
  onSearchPress?: () => void;
}

export function GlassHeader({
  title,
  subtitle,
  onBack,
  rightAction,
  showNotification,
  notificationCount = 0,
  onNotificationPress,
  searchPlaceholder,
  onSearchPress,
}: GlassHeaderProps) {
  return (
    <View style={styles.container}>
      {searchPlaceholder ? (
        <PressableScale onPress={onSearchPress} style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.grey700} />
          <View style={styles.searchTextCol}>
            <Text style={styles.searchTitle}>{title}</Text>
            <Text style={styles.searchSubtitle} numberOfLines={1}>
              {searchPlaceholder}
            </Text>
          </View>
          {showNotification && (
            <Pressable onPress={onNotificationPress} style={styles.filterBtn} hitSlop={8}>
              <Ionicons name="options-outline" size={18} color={colors.grey700} />
              {notificationCount > 0 && <View style={styles.dot} />}
            </Pressable>
          )}
        </PressableScale>
      ) : (
        <View style={styles.standardRow}>
          <View style={styles.left}>
            {onBack && (
              <Pressable onPress={onBack} style={styles.backButton} hitSlop={8}>
                <Ionicons name="chevron-back" size={24} color={colors.grey700} />
              </Pressable>
            )}
            <View style={styles.titles}>
              {subtitle ? <Text style={styles.eyebrow}>{subtitle}</Text> : null}
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
            </View>
          </View>
          <View style={styles.right}>
            {showNotification && (
              <PressableScale onPress={onNotificationPress} style={styles.iconButton}>
                <Ionicons name="notifications-outline" size={20} color={colors.grey700} />
                {notificationCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {notificationCount > 9 ? '9+' : notificationCount}
                    </Text>
                  </View>
                )}
              </PressableScale>
            )}
            {rightAction}
          </View>
        </View>
      )}
    </View>
  );
}

/** Airbnb-style horizontal category / filter chips */
interface ChipOption<T extends string> {
  value: T;
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

interface ChipRowProps<T extends string> {
  options: ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function ChipRow<T extends string>({ options, value, onChange }: ChipRowProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipRow}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <PressableScale
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.chip, active && styles.chipActive]}
            scaleTo={0.94}
          >
            {option.icon && (
              <Ionicons
                name={option.icon}
                size={15}
                color={active ? colors.white : colors.grey700}
              />
            )}
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{option.label}</Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 8,
    paddingBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: borderRadius.full,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.grey200,
    ...shadows.search,
  },
  searchTextCol: {
    flex: 1,
  },
  searchTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.grey700,
  },
  searchSubtitle: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.grey400,
    marginTop: 1,
  },
  filterBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.grey200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.primary,
  },
  standardRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    marginRight: 4,
    marginLeft: -6,
  },
  titles: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginBottom: 2,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.5,
    color: colors.text.primary,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 2,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.grey200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: colors.primary,
    borderRadius: 9,
    minWidth: 17,
    height: 17,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: colors.white,
    fontSize: 10,
    fontFamily: fonts.bold,
  },
  chipRow: {
    gap: 10,
    paddingVertical: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.grey200,
    backgroundColor: colors.white,
  },
  chipActive: {
    backgroundColor: colors.grey700,
    borderColor: colors.grey700,
  },
  chipText: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.grey700,
  },
  chipTextActive: {
    color: colors.white,
  },
});
