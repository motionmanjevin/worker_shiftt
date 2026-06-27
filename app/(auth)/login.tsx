import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Link, router, Href } from 'expo-router';
import { GradientBackground } from '@/components/layout/GradientBackground';
import { GlassInput } from '@/components/ui/GlassInput';
import { GlassButton } from '@/components/ui/GlassButton';
import { WorkerShiftLogo } from '@/components/brand/WorkerShiftLogo';
import { useAuthStore } from '@/stores/authStore';
import { colors, fonts, spacing } from '@/theme';
import { FadeIn } from '@/components/ui/FadeIn';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { signIn, isLoading } = useAuthStore();

  const handleLogin = async () => {
    setError('');
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }
    try {
      await signIn(email, password);
      const role = useAuthStore.getState().user?.role;
      if (role === 'admin' || role === 'super_admin') {
        router.replace('/(admin)');
      } else {
        router.replace('/(staff)');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Sign in failed. Please try again.';
      if (/email not confirmed|confirm/i.test(msg)) {
        setError('Please verify your email first. Check your inbox for the confirmation link.');
      } else {
        setError(msg);
      }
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
          <FadeIn>
            <View style={styles.logoSection}>
              <WorkerShiftLogo width={152} height={102} />
              <Text style={styles.appName}>Worker Shift</Text>
              <Text style={styles.tagline}>Welcome back</Text>
            </View>
          </FadeIn>

          <FadeIn delay={80}>
            <View style={styles.form}>
              <GlassInput
                label="Email"
                placeholder="you@company.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
              <GlassInput
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <GlassButton
                title="Continue"
                onPress={handleLogin}
                loading={isLoading}
                size="lg"
                fullWidth
                variant="dark"
              />
            </View>
          </FadeIn>

          <View style={styles.registerBlock}>
            <View style={styles.registerRow}>
              <Text style={styles.registerText}>Managing a company? </Text>
              <Link href="/(auth)/register" style={styles.registerLink}>
                Create workspace
              </Link>
            </View>
            <View style={styles.registerRow}>
              <Text style={styles.registerText}>First time as staff? </Text>
              <Link href={'/(auth)/staff-setup' as Href} style={styles.registerLink}>
                Set up account
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: 64,
    paddingBottom: 40,
  },
  logoSection: {
    marginBottom: 32,
    alignItems: 'center',
  },
  appName: {
    fontFamily: fonts.extraBold,
    fontSize: 32,
    letterSpacing: -0.8,
    color: colors.text.primary,
    marginTop: 18,
    textAlign: 'center',
  },
  tagline: {
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text.secondary,
    marginTop: 6,
    textAlign: 'center',
  },
  form: { marginBottom: 20 },
  error: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.error,
    marginBottom: 12,
  },
  registerBlock: {
    marginBottom: 8,
    gap: 10,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  registerText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text.secondary,
  },
  registerLink: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.text.primary,
    textDecorationLine: 'underline',
  },
});
