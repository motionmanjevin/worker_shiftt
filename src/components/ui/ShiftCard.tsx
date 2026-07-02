import React from 'react';
import { StyleSheet, View, Text, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, borderRadius } from '@/theme';
import { formatShiftDate, formatTime, getShiftDuration } from '@/utils/format';
import { getTimeOfDayImage } from '@/utils/timeOfDay';
import { Shift, ShiftAssignment } from '@/types';
import { PressableScale } from './PressableScale';

interface ShiftCardProps {
  shift: Shift;
  assignment?: ShiftAssignment;
  onPress?: () => void;
  compact?: boolean;
}

const statusLabel: Record<string, string> = {
  scheduled: 'Scheduled',
  in_progress: 'Live now',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No show',
};

export function ShiftCard({ shift, assignment, onPress, compact }: ShiftCardProps) {
  const duration = getShiftDuration(shift.start_time, shift.end_time);
  const status = assignment?.status ?? shift.status;
  const hours = Math.round((duration / 60) * 10) / 10;
  const assigned = shift.assignments?.length ?? 0;
  const background = getTimeOfDayImage(shift.start_time);

  const card = (
    <View style={styles.card}>
      <ImageBackground source={background} style={styles.media} imageStyle={styles.mediaImage}>
        <LinearGradient
          colors={['rgba(0,0,0,0.15)', 'rgba(0,0,0,0.55)']}
          style={styles.overlay}
        >
          <View style={styles.mediaContent}>
            <Text style={styles.mediaTime}>{formatTime(shift.start_time)}</Text>
            <Text style={styles.mediaTimeEnd}>– {formatTime(shift.end_time)}</Text>
          </View>
          <View style={styles.mediaBadge}>
            <Text style={styles.mediaBadgeText}>{statusLabel[status] ?? status}</Text>
          </View>
        </LinearGradient>
      </ImageBackground>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {shift.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {formatShiftDate(shift.start_time)} · {hours}h
          {shift.location && !compact ? ` · ${shift.location}` : ''}
        </Text>
        {!compact && (
          <View style={styles.footer}>
            <Ionicons name="people-outline" size={14} color={colors.grey400} />
            <Text style={styles.footerText}>
              {assigned} of {shift.max_staff} assigned
            </Text>
          </View>
        )}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <PressableScale onPress={onPress} style={styles.wrap}>
        {card}
      </PressableScale>
    );
  }

  return <View style={styles.wrap}>{card}</View>;
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 20,
  },
  card: {},
  media: {
    height: 160,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  mediaImage: {
    borderRadius: borderRadius.md,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 16,
  },
  mediaContent: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  mediaTime: {
    fontFamily: fonts.bold,
    fontSize: 28,
    color: colors.white,
    letterSpacing: -0.5,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  mediaTimeEnd: {
    fontFamily: fonts.medium,
    fontSize: 16,
    color: 'rgba(255,255,255,0.88)',
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  mediaBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: colors.white,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  mediaBadgeText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.grey700,
  },
  body: {
    paddingTop: 12,
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  meta: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: 3,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  footerText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
  },
});
