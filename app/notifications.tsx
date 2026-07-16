import React, { useState, useCallback } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuthStore } from '@/stores/authStore';
import { notificationService } from '@/services/notificationService';
import { Notification } from '@/types';
import { colors, fonts } from '@/theme';
import { formatRelative } from '@/utils/format';

const typeIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  shift_assigned: 'calendar',
  shift_reminder: 'alarm',
  shift_swap: 'swap-horizontal',
  time_off: 'airplane',
  performance: 'trending-up',
  system: 'information-circle',
  job_assigned: 'checkmark-circle',
  task_verification: 'videocam',
};

function isTaskVerificationNotif(notif: Notification): boolean {
  if (notif.type === 'task_verification') return true;
  const data = notif.data as { job_assignment_id?: string } | undefined;
  return (
    !!data?.job_assignment_id &&
    /CCTV|claimed complete|verification/i.test(`${notif.title} ${notif.message}`)
  );
}

export default function NotificationsScreen() {
  const { user } = useAuthStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const load = useCallback(() => {
    if (user) {
      notificationService.getNotifications(user.id).then(setNotifications);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleMarkAllRead = async () => {
    if (user) {
      await notificationService.markAllAsRead(user.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    }
  };

  const openNotification = async (notif: Notification) => {
    if (!notif.is_read) {
      try {
        await notificationService.markAsRead(notif.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
        );
      } catch {
        /* ignore */
      }
    }

    if (isTaskVerificationNotif(notif) && notif.data) {
      router.push({
        pathname: '/verify-task',
        params: {
          notificationId: notif.id,
          payload: JSON.stringify(notif.data),
        },
      });
    }
  };

  const hasUnread = notifications.some((n) => !n.is_read);

  return (
    <ScreenContainer onRefresh={load}>
      <GlassHeader
        title="Notifications"
        onBack={() => router.back()}
        rightAction={
          hasUnread ? (
            <Pressable onPress={handleMarkAllRead} hitSlop={8}>
              <Text style={styles.markRead}>Mark all</Text>
            </Pressable>
          ) : undefined
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon="notifications-off-outline"
          title="No notifications"
          description="You're all caught up."
        />
      ) : (
        notifications.map((notif) => {
          const verify = isTaskVerificationNotif(notif);
          return (
            <Pressable key={notif.id} style={styles.row} onPress={() => openNotification(notif)}>
              <View style={[styles.iconBox, verify && styles.iconVerify]}>
                <Ionicons
                  name={verify ? 'videocam' : typeIcons[notif.type] ?? 'notifications'}
                  size={18}
                  color={verify ? colors.primary : colors.grey700}
                />
              </View>
              <View style={styles.content}>
                <View style={styles.titleRow}>
                  <Text
                    style={[styles.title, !notif.is_read && styles.titleUnread]}
                    numberOfLines={1}
                  >
                    {notif.title}
                  </Text>
                  {!notif.is_read && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.message} numberOfLines={2}>
                  {notif.message}
                </Text>
                <Text style={styles.time}>{formatRelative(notif.created_at)}</Text>
              </View>
              {verify && <Ionicons name="chevron-forward" size={18} color={colors.grey300} />}
            </Pressable>
          );
        })
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  markRead: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.text.primary,
    textDecorationLine: 'underline',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.offWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconVerify: {
    backgroundColor: colors.primaryMuted,
  },
  content: { flex: 1 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.text.primary,
    flexShrink: 1,
  },
  titleUnread: {
    fontFamily: fonts.semiBold,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  message: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: 2,
    lineHeight: 19,
  },
  time: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 4,
  },
});
