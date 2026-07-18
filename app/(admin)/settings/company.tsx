import React, { useState } from 'react';
import { StyleSheet, Text, Alert } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GlassHeader } from '@/components/ui/GlassHeader';
import { GlassInput } from '@/components/ui/GlassInput';
import { GlassButton } from '@/components/ui/GlassButton';
import { useAuthStore } from '@/stores/authStore';
import { settingsService } from '@/services/settingsService';
import { colors, fonts, spacing } from '@/theme';

export default function CompanyProfileScreen() {
  const { company, setCompany } = useAuthStore();
  const [name, setName] = useState(company?.name ?? '');
  const [industry, setIndustry] = useState(company?.industry ?? '');
  const [address, setAddress] = useState(company?.address ?? '');
  const [phone, setPhone] = useState(company?.phone ?? '');
  const [email, setEmail] = useState(company?.email ?? '');
  const [timezone, setTimezone] = useState(company?.timezone ?? 'UTC');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (!company) return;
    if (!name.trim()) {
      setError('Company name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const updated = await settingsService.updateCompany(company.id, {
        name: name.trim(),
        industry: industry.trim() || undefined,
        address: address.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        timezone: timezone.trim() || 'UTC',
      });
      setCompany(updated);
      Alert.alert('Saved', 'Company profile updated.');
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <GlassHeader title="Company profile" onBack={() => router.back()} />
      <GlassInput label="Name" value={name} onChangeText={setName} placeholder="Anaba Salon" />
      <GlassInput
        label="Industry"
        value={industry}
        onChangeText={setIndustry}
        placeholder="Hair salon, restaurant, clinic…"
      />
      <GlassInput label="Address" value={address} onChangeText={setAddress} placeholder="Street, city" />
      <GlassInput label="Phone" value={phone} onChangeText={setPhone} placeholder="+1…" keyboardType="phone-pad" />
      <GlassInput
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="hello@company.com"
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <GlassInput label="Timezone" value={timezone} onChangeText={setTimezone} placeholder="America/New_York" />
      {!!error && <Text style={styles.error}>{error}</Text>}
      <GlassButton title="Save changes" onPress={save} loading={saving} fullWidth variant="dark" style={{ marginTop: 12 }} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  error: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.error,
    marginTop: spacing.sm,
  },
});
