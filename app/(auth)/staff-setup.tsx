import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
} from 'react-native';
import { router, Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { GradientBackground } from '@/components/layout/GradientBackground';
import { GlassInput } from '@/components/ui/GlassInput';
import { GlassButton } from '@/components/ui/GlassButton';
import { useAuthStore } from '@/stores/authStore';
import { authService } from '@/services/authService';
import { StaffInviteValidation } from '@/types';
import { colors, fonts, spacing, borderRadius } from '@/theme';

export default function StaffSetupScreen() {
  const [employeeId, setEmployeeId] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [invite, setInvite] = useState<StaffInviteValidation | null>(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const { setupStaffAccount, isLoading } = useAuthStore();

  const handleValidate = async () => {
    setError('');
    if (!employeeId.trim() || !inviteCode.trim()) {
      setError('Enter your Staff ID and invite code.');
      return;
    }
    setChecking(true);
    try {
      const result = await authService.validateStaffInvite(employeeId, inviteCode);
      setInvite(result);
    } catch (e) {
      setInvite(null);
      setError(e instanceof Error ? e.message : 'Invalid Staff ID or invite code.');
    } finally {
      setChecking(false);
    }
  };

  const handleSetup = async () => {
    setError('');
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    try {
      const result = await setupStaffAccount(employeeId, inviteCode, password);
      if (result.status === 'needs_confirmation') {
        router.replace(
          `/(auth)/check-email?email=${encodeURIComponent(result.email)}` as Href
        );
        return;
      }
      router.replace('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not set up your account.');
    }
  };

  return (
    <GradientBackground>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={8}>
            <Ionicons name="chevron-back" size={24} color={colors.grey700} />
          </Pressable>

          <Text style={styles.title}>Staff first sign-in</Text>
          <Text style={styles.subtitle}>
            Use the Staff ID and invite code from your manager, then choose your password.
          </Text>

          <GlassInput
            label="Staff ID"
            placeholder="EMP-101"
            value={employeeId}
            onChangeText={(t) => {
              setEmployeeId(t);
              setInvite(null);
            }}
            autoCapitalize="characters"
          />
          <GlassInput
            label="Invite code"
            placeholder="6-character code"
            value={inviteCode}
            onChangeText={(t) => {
              setInviteCode(t);
              setInvite(null);
            }}
            autoCapitalize="characters"
          />

          {!invite && (
            <GlassButton
              title="Verify invite"
              onPress={handleValidate}
              loading={checking}
              size="lg"
              fullWidth
              variant="dark"
            />
          )}

          {invite && (
            <View style={styles.inviteCard}>
              <Text style={styles.inviteEyebrow}>You're joining</Text>
              <Text style={styles.inviteCompany}>{invite.company_name}</Text>
              <Text style={styles.inviteName}>{invite.full_name}</Text>
              <Text style={styles.inviteMeta}>
                {[invite.position, invite.department, invite.employee_id].filter(Boolean).join(' · ')}
              </Text>
              <Text style={styles.inviteEmail}>{invite.email}</Text>

              <View style={styles.passwordBlock}>
                <GlassInput
                  label="Choose a password"
                  placeholder="At least 6 characters"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
                <GlassInput
                  label="Confirm password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                />
              </View>

              <GlassButton
                title="Create account"
                onPress={handleSetup}
                loading={isLoading}
                size="lg"
                fullWidth
                variant="dark"
              />
              <Text style={styles.verifyNote}>
                We’ll email a verification link to confirm your account before you can sign in.
              </Text>
            </View>
          )}

          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingTop: 64,
    paddingBottom: 40,
  },
  backButton: {
    marginBottom: 16,
    marginLeft: -6,
    alignSelf: 'flex-start',
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 26,
    letterSpacing: -0.5,
    color: colors.text.primary,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text.secondary,
    marginTop: 6,
    marginBottom: 28,
    lineHeight: 21,
  },
  inviteCard: {
    marginTop: 20,
    backgroundColor: colors.offWhite,
    borderRadius: borderRadius.md,
    padding: 16,
  },
  inviteEyebrow: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text.secondary,
  },
  inviteCompany: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.text.primary,
    marginTop: 4,
  },
  inviteName: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    color: colors.text.primary,
    marginTop: 10,
  },
  inviteMeta: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 2,
  },
  inviteEmail: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.tertiary,
    marginTop: 2,
    marginBottom: 8,
  },
  passwordBlock: {
    marginTop: 8,
  },
  error: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.error,
    marginTop: 14,
  },
  verifyNote: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.text.secondary,
    lineHeight: 17,
    marginTop: 12,
  },
});
