import React, { useMemo, useState, useEffect } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { GlassButton } from '@/components/ui/GlassButton';
import { Badge } from '@/components/ui/Badge';
import { FadeIn } from '@/components/ui/FadeIn';
import { verificationService } from '@/services/verificationService';
import { notificationService, CCTV_FOOTAGE } from '@/services/notificationService';
import { TaskVerificationPayload } from '@/types';
import { colors, fonts, spacing, borderRadius } from '@/theme';
import { formatDateTime, formatTime } from '@/utils/format';

export default function VerifyTaskScreen() {
  const params = useLocalSearchParams<{
    notificationId?: string;
    payload?: string;
  }>();

  const payload = useMemo<TaskVerificationPayload | null>(() => {
    try {
      if (params.payload) return JSON.parse(params.payload) as TaskVerificationPayload;
    } catch {
      /* ignore */
    }
    return null;
  }, [params.payload]);

  const [angle, setAngle] = useState<'primary' | 'secondary'>('primary');
  const [overlayVisible, setOverlayVisible] = useState(true);
  const [decision, setDecision] = useState<'confirmed' | 'flagged' | null>(null);
  const [verdict, setVerdict] = useState<ReturnType<typeof verificationService.analyze> | null>(null);

  const source = angle === 'primary' ? CCTV_FOOTAGE.primary : CCTV_FOOTAGE.secondary;
  const player = useVideoPlayer(CCTV_FOOTAGE.primary, (p) => {
    p.loop = true;
    p.play();
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await player.replaceAsync(source);
        if (!cancelled) player.play();
      } catch {
        /* ignore replace race */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [source, player]);

  useEffect(() => {
    let cancelled = false;
    if (!payload) {
      setVerdict(null);
      return;
    }
    (async () => {
      const result = await verificationService.analyzeRemote(payload);
      if (!cancelled) setVerdict(result);
    })();
    return () => {
      cancelled = true;
    };
  }, [payload]);

  const onClose = async () => {
    if (params.notificationId) {
      try {
        await notificationService.markAsRead(params.notificationId);
      } catch {
        /* ignore */
      }
    }
    router.back();
  };

  if (!payload || !verdict) {
    return (
      <ScreenContainer>
        <GlassHeader title="Task verification" onBack={() => router.back()} />
        <Text style={styles.missing}>This verification link is missing task details.</Text>
      </ScreenContainer>
    );
  }

  const verdictVariant =
    verdict.verdict === 'verified'
      ? 'success'
      : verdict.verdict === 'uncertain'
        ? 'warning'
        : 'error';

  return (
    <ScreenContainer>
      <GlassHeader title="Task verification" onBack={onClose} />

      <FadeIn>
        <Text style={styles.taskTitle}>{payload.task_title}</Text>
        <Text style={styles.staffLine}>
          Claimed by {payload.staff_name}
          {payload.shift_title ? ` · ${payload.shift_title}` : ''}
        </Text>
      </FadeIn>

      <View style={styles.videoShell}>
        <VideoView
          style={styles.video}
          player={player}
          contentFit="cover"
          nativeControls
          fullscreenOptions={{ enable: true }}
        />
        {overlayVisible && (
          <Pressable style={styles.overlay} onPress={() => setOverlayVisible(false)}>
            <View style={styles.overlayBadge}>
              <Ionicons name="videocam" size={14} color={colors.white} />
              <Text style={styles.overlayText}>CCTV live review</Text>
            </View>
            <Text style={styles.overlayHint}>Tap to dismiss overlay</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.angleRow}>
        <Pressable
          style={[styles.angleChip, angle === 'primary' && styles.angleActive]}
          onPress={() => setAngle('primary')}
        >
          <Text style={[styles.angleText, angle === 'primary' && styles.angleTextActive]}>
            Floor cam
          </Text>
        </Pressable>
        <Pressable
          style={[styles.angleChip, angle === 'secondary' && styles.angleActive]}
          onPress={() => setAngle('secondary')}
        >
          <Text style={[styles.angleText, angle === 'secondary' && styles.angleTextActive]}>
            Query cam
          </Text>
        </Pressable>
        {!overlayVisible && (
          <Pressable onPress={() => setOverlayVisible(true)} hitSlop={8}>
            <Text style={styles.showOverlay}>Show overlay</Text>
          </Pressable>
        )}
      </View>

      <Text style={styles.section}>Timestamps</Text>
      <View style={styles.timeCard}>
        {verdict.timestamps.map((t, i) => (
          <View key={`${t.label}-${i}`} style={styles.timeRow}>
            <View style={styles.timeDot} />
            <View style={{ flex: 1 }}>
              <Text style={styles.timeLabel}>{t.label}</Text>
              {!!t.note && <Text style={styles.timeNote}>{t.note}</Text>}
            </View>
            <Text style={styles.timeValue}>{formatTime(t.at)}</Text>
          </View>
        ))}
        <Text style={styles.claimedAt}>Claimed {formatDateTime(payload.claimed_at)}</Text>
      </View>

      <Text style={styles.section}>AI verification</Text>
      <View style={styles.verdictCard}>
        <View style={styles.verdictHeader}>
          <Badge label={verdict.verdict.replace('_', ' ')} variant={verdictVariant} size="md" />
          <Text style={styles.conf}>{Math.round(verdict.confidence * 100)}% confidence</Text>
        </View>
        <Text style={styles.summary}>{verdict.summary}</Text>
        {verdict.evidence.map((e, i) => (
          <Text key={i} style={styles.evidence}>
            · {e}
          </Text>
        ))}
      </View>

      {decision ? (
        <View style={styles.decisionBanner}>
          <Ionicons
            name={decision === 'confirmed' ? 'checkmark-circle' : 'flag'}
            size={18}
            color={decision === 'confirmed' ? colors.success : colors.warning}
          />
          <Text style={styles.decisionText}>
            {decision === 'confirmed' ? 'Marked verified by admin' : 'Flagged for follow-up'}
          </Text>
        </View>
      ) : (
        <View style={styles.actions}>
          <GlassButton
            title="Confirm verified"
            onPress={() => setDecision('confirmed')}
            fullWidth
            variant="dark"
          />
          <GlassButton
            title="Flag incomplete"
            onPress={() => setDecision('flagged')}
            fullWidth
            variant="outline"
            style={{ marginTop: 10 }}
          />
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  missing: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text.secondary,
    marginTop: spacing.xl,
  },
  taskTitle: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.text.primary,
    marginBottom: 4,
  },
  staffLine: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  videoShell: {
    height: 220,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    backgroundColor: colors.grey800,
    marginBottom: spacing.md,
  },
  video: { width: '100%', height: '100%' },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'space-between',
    padding: 14,
  },
  overlayBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  overlayText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.white,
  },
  overlayHint: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    alignSelf: 'center',
  },
  angleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.xl,
  },
  angleChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.offWhite,
  },
  angleActive: { backgroundColor: colors.grey700 },
  angleText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text.secondary,
  },
  angleTextActive: { color: colors.white },
  showOverlay: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.primary,
    marginLeft: 4,
  },
  section: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  timeCard: {
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
  },
  timeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginTop: 5,
  },
  timeLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.text.primary,
  },
  timeNote: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 2,
  },
  timeValue: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text.secondary,
  },
  claimedAt: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 4,
  },
  verdictCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  verdictHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  conf: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.text.secondary,
  },
  summary: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.primary,
    lineHeight: 21,
    marginBottom: 8,
  },
  evidence: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    lineHeight: 19,
    marginTop: 4,
  },
  actions: { marginBottom: spacing.xxl },
  decisionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.xxl,
  },
  decisionText: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.text.primary,
  },
});
