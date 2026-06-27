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
import { colors, fonts, spacing, borderRadius } from '@/theme';

export default function RegisterScreen() {
  const [step, setStep] = useState<1 | 2>(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [address, setAddress] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [error, setError] = useState('');
  const { signUpAdmin, isLoading } = useAuthStore();

  const goNext = () => {
    setError('');
    if (!fullName || !email || !password) {
      setError('Please fill in all account fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setStep(2);
  };

  const handleRegister = async () => {
    setError('');
    if (!companyName.trim()) {
      setError('Company name is required.');
      return;
    }
    try {
      const result = await signUpAdmin(email, password, fullName, {
        name: companyName,
        industry: industry || undefined,
        address: address || undefined,
        phone: companyPhone || undefined,
        email,
      });
      if (result.status === 'needs_confirmation') {
        router.replace(
          `/(auth)/check-email?email=${encodeURIComponent(result.email)}` as Href
        );
        return;
      }
      const role = useAuthStore.getState().user?.role;
      if (role === 'admin' || role === 'super_admin') {
        router.replace('/(admin)' as Href);
      } else {
        router.replace('/' as Href);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Registration failed. Please try again.');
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
          <Pressable
            onPress={() => (step === 1 ? router.back() : setStep(1))}
            style={styles.backButton}
            hitSlop={8}
          >
            <Ionicons name="chevron-back" size={24} color={colors.grey700} />
          </Pressable>

          <Text style={styles.stepLabel}>Step {step} of 2</Text>
          <Text style={styles.title}>
            {step === 1 ? 'Create your admin account' : 'Onboard your company'}
          </Text>
          <Text style={styles.subtitle}>
            {step === 1
              ? 'Managers sign up here. You’ll become the admin for your company.'
              : 'Tell us about the company you’ll manage. Staff are added later from Team.'}
          </Text>

          {step === 1 ? (
            <>
              <GlassInput
                label="Your full name"
                placeholder="Sarah Mitchell"
                value={fullName}
                onChangeText={setFullName}
                autoComplete="name"
              />
              <GlassInput
                label="Work email"
                placeholder="you@company.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
              <GlassInput
                label="Password"
                placeholder="At least 6 characters"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <GlassButton title="Continue" onPress={goNext} size="lg" fullWidth variant="dark" />
            </>
          ) : (
            <>
              <GlassInput
                label="Company name"
                placeholder="Acme Healthcare Group"
                value={companyName}
                onChangeText={setCompanyName}
              />
              <GlassInput
                label="Industry"
                placeholder="Healthcare, Hospitality, Retail…"
                value={industry}
                onChangeText={setIndustry}
              />
              <GlassInput
                label="Address"
                placeholder="123 Main St, City"
                value={address}
                onChangeText={setAddress}
              />
              <GlassInput
                label="Company phone"
                placeholder="+1 (555) 000-0000"
                value={companyPhone}
                onChangeText={setCompanyPhone}
                keyboardType="phone-pad"
              />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Text style={styles.legal}>
                By continuing, you create this company workspace and become its administrator.
                We’ll send a verification email — confirm it, then sign in to finish setup. Staff
                cannot self-register; you’ll invite them with a Staff ID and invite code.
              </Text>
              <GlassButton
                title="Create company"
                onPress={handleRegister}
                loading={isLoading}
                size="lg"
                fullWidth
                variant="dark"
              />
            </>
          )}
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
  stepLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.primary,
    marginBottom: 6,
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
  error: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.error,
    marginBottom: 12,
  },
  legal: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.text.secondary,
    lineHeight: 17,
    marginBottom: 16,
  },
});
