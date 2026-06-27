import React, { useState } from 'react';
import { StyleSheet, Text, View, KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { GradientBackground } from '@/components/layout/GradientBackground';
import { GlassButton } from '@/components/ui/GlassButton';
import { useAuthStore } from '@/stores/authStore';
import { colors, fonts, spacing } from '@/theme';

/**
 * Shown after signup while Confirm email is enabled.
 * Default Supabase template uses a confirmation link (no custom template needed).
 * After clicking the link, user returns here / to login and signs in with password.
 */
export default function CheckEmailScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const email = typeof params.email === 'string' ? params.email : '';
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const { resendConfirmationEmail } = useAuthStore();

  const handleResend = async () => {
    if (!email) {
      setError('Missing email address.');
      return;
    }
    setError('');
    setMessage('');
    setSending(true);
    try {
      await resendConfirmationEmail(email);
      setMessage('Verification email sent again. Check inbox and spam.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not resend email.');
    } finally {
      setSending(false);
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
          <Pressable onPress={() => router.replace('/(auth)/login')} style={styles.backButton} hitSlop={8}>
            <Ionicons name="chevron-back" size={24} color={colors.grey700} />
          </Pressable>

          <View style={styles.iconWrap}>
            <Ionicons name="mail-outline" size={36} color={colors.primary} />
          </View>

          <Text style={styles.title}>Check your email</Text>
          <Text style={styles.subtitle}>
            We sent a confirmation link{email ? ` to ${email}` : ''}. Open it once to verify, then
            come back and sign in with your password.
          </Text>

          <Text style={styles.hint}>
            If the link opens a blank localhost page, your account may still be verified — go to Sign
            in. Only click the link once; clicking again shows “expired”.
          </Text>

          {message ? <Text style={styles.success}>{message}</Text> : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <GlassButton
            title="I’ve verified — Sign in"
            onPress={() => router.replace('/(auth)/login')}
            size="lg"
            fullWidth
            variant="dark"
          />
          <GlassButton
            title="Resend confirmation email"
            onPress={handleResend}
            loading={sending}
            size="lg"
            fullWidth
            variant="secondary"
            style={styles.secondary}
          />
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
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: colors.offWhite,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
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
    marginBottom: 16,
    lineHeight: 21,
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text.tertiary,
    lineHeight: 18,
    marginBottom: 24,
  },
  success: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.success,
    marginBottom: 12,
  },
  error: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.error,
    marginBottom: 12,
  },
  secondary: {
    marginTop: 12,
  },
});
