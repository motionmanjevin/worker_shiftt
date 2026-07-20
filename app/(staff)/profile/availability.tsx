import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { GlassInput } from '@/components/ui/GlassInput';
import { GlassButton } from '@/components/ui/GlassButton';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useAuthStore } from '@/stores/authStore';
import { settingsService } from '@/services/settingsService';
import { DAY_LABELS } from '@/data/industryTemplates';
import { StaffSettingsPrefs } from '@/types';
import { colors, fonts, spacing, borderRadius } from '@/theme';

export default function StaffAvailabilityScreen() {
  const { user, setUser } = useAuthStore();
  const [avail, setAvail] = useState<NonNullable<StaffSettingsPrefs['availability']>>({
    preferred_days: [1, 2, 3, 4, 5],
    preferred_start: '09:00',
    preferred_end: '17:00',
    max_hours_per_week: 40,
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    settingsService.getStaffPrefs(user.id).then((p) => {
      if (p.availability) setAvail({ ...avail, ...p.availability });
      else if (user.availability && typeof user.availability === 'object') {
        setAvail({ ...avail, ...(user.availability as StaffSettingsPrefs['availability']) });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const toggleDay = (d: number) => {
    setAvail((prev) => {
      const days = prev.preferred_days ?? [];
      return {
        ...prev,
        preferred_days: days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort(),
      };
    });
  };

  const save = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const current = await settingsService.getStaffPrefs(user.id);
      await settingsService.saveStaffPrefs(user.id, { ...current, availability: avail });
      const updated = await settingsService.updateProfile(user.id, { availability: avail });
      setUser(updated);
      Alert.alert('Saved', 'Availability preferences updated for scheduling.');
      router.back();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <GlassHeader title="Availability" onBack={() => router.back()} />
      <SectionHeader title="Preferred days" />
      <View style={styles.days}>
        {DAY_LABELS.map((label, d) => {
          const on = (avail.preferred_days ?? []).includes(d);
          return (
            <Pressable key={label} onPress={() => toggleDay(d)} style={[styles.day, on && styles.dayOn]}>
              <Text style={[styles.dayText, on && styles.dayTextOn]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      <GlassInput
        label="Preferred start"
        value={avail.preferred_start ?? ''}
        onChangeText={(t) => setAvail((a) => ({ ...a, preferred_start: t }))}
        placeholder="09:00"
      />
      <GlassInput
        label="Preferred end"
        value={avail.preferred_end ?? ''}
        onChangeText={(t) => setAvail((a) => ({ ...a, preferred_end: t }))}
        placeholder="17:00"
      />
      <GlassInput
        label="Max hours / week"
        value={String(avail.max_hours_per_week ?? 40)}
        onChangeText={(t) =>
          setAvail((a) => ({ ...a, max_hours_per_week: Number(t.replace(/[^\d]/g, '')) || 0 }))
        }
        keyboardType="number-pad"
      />
      <GlassInput
        label="Notes for admin"
        value={avail.notes ?? ''}
        onChangeText={(t) => setAvail((a) => ({ ...a, notes: t }))}
        placeholder="e.g. Prefer mornings, no Sundays"
      />

      <GlassButton
        title="Save availability"
        onPress={save}
        loading={saving}
        fullWidth
        variant="dark"
        style={{ marginTop: 12 }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  days: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.xl,
  },
  day: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.offWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayOn: { backgroundColor: colors.grey700 },
  dayText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.text.secondary,
  },
  dayTextOn: { color: colors.white },
});
