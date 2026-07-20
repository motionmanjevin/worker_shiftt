import React, { useState } from 'react';
import { StyleSheet, Text, Alert, View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { GlassInput } from '@/components/ui/GlassInput';
import { GlassButton } from '@/components/ui/GlassButton';
import { useAuthStore } from '@/stores/authStore';
import { settingsService } from '@/services/settingsService';
import { colors, fonts, spacing, borderRadius } from '@/theme';

const SKILL_SUGGESTIONS = [
  'Cutting',
  'Color',
  'Styling',
  'Extensions',
  'Reception',
  'Customer service',
  'Inventory',
  'Training',
];

export default function StaffEditProfileScreen() {
  const { user, setUser } = useAuthStore();
  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [position, setPosition] = useState(user?.position ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [skills, setSkills] = useState<string[]>(user?.skills ?? []);
  const [skillDraft, setSkillDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleSkill = (skill: string) => {
    setSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const addDraft = () => {
    const s = skillDraft.trim();
    if (!s) return;
    if (!skills.includes(s)) setSkills((prev) => [...prev, s]);
    setSkillDraft('');
  };

  const save = async () => {
    if (!user) return;
    if (!fullName.trim()) {
      setError('Name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const updated = await settingsService.updateProfile(user.id, {
        full_name: fullName.trim(),
        phone: phone.trim() || undefined,
        position: position.trim() || undefined,
        department: department.trim() || undefined,
        skills,
      });
      setUser(updated);
      Alert.alert('Saved', 'Your profile was updated.');
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <GlassHeader title="Edit profile" onBack={() => router.back()} />
      <GlassInput label="Full name" value={fullName} onChangeText={setFullName} />
      <GlassInput
        label="Phone"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        placeholder="+1…"
      />
      <GlassInput label="Position" value={position} onChangeText={setPosition} placeholder="Stylist" />
      <GlassInput
        label="Department"
        value={department}
        onChangeText={setDepartment}
        placeholder="Color / Floor"
      />

      <Text style={styles.section}>Skills</Text>
      <View style={styles.skillWrap}>
        {SKILL_SUGGESTIONS.map((s) => {
          const on = skills.includes(s);
          return (
            <Pressable
              key={s}
              onPress={() => toggleSkill(s)}
              style={[styles.skillChip, on && styles.skillOn]}
            >
              <Text style={[styles.skillText, on && styles.skillTextOn]}>{s}</Text>
            </Pressable>
          );
        })}
        {skills
          .filter((s) => !SKILL_SUGGESTIONS.includes(s))
          .map((s) => (
            <Pressable key={s} onPress={() => toggleSkill(s)} style={[styles.skillChip, styles.skillOn]}>
              <Text style={[styles.skillText, styles.skillTextOn]}>{s}</Text>
            </Pressable>
          ))}
      </View>
      <GlassInput
        label="Add skill"
        value={skillDraft}
        onChangeText={setSkillDraft}
        placeholder="Type and tap Add"
        onSubmitEditing={addDraft}
      />
      <GlassButton title="Add skill" onPress={addDraft} variant="outline" fullWidth />

      {!!error && <Text style={styles.error}>{error}</Text>}
      <GlassButton
        title="Save profile"
        onPress={save}
        loading={saving}
        fullWidth
        variant="dark"
        style={{ marginTop: 16 }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.text.primary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  skillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.md },
  skillChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.offWhite,
  },
  skillOn: { backgroundColor: colors.grey700 },
  skillText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text.secondary,
  },
  skillTextOn: { color: colors.white },
  error: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.error,
    marginTop: spacing.sm,
  },
});
