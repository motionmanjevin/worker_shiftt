import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { GradientBackground } from '@/components/layout/GradientBackground';
import { LoadingSpinner } from '@/components/ui/EmptyState';
import { GlassButton } from '@/components/ui/GlassButton';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/stores/authStore';
import { colors, fonts, spacing } from '@/theme';

export default function AuthCallbackScreen() {
  const applySession = useAuthStore((s) => s.applySession);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const run = async (url: string | null) => {
      if (!url || cancelled) return;
      try {
        const session = await authService.createSessionFromUrl(url);
        if (cancelled) return;
        if (session) {
          applySession(session);
          setDone(true);
          router.replace('/');
          return;
        }
        // Link opened app but tokens already consumed / missing — user can sign in
        setDone(true);
        router.replace('/(auth)/login');
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Could not verify email.');
        }
      }
    };

    Linking.getInitialURL().then(run);
    const sub = Linking.addEventListener('url', ({ url }) => run(url));
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [applySession]);

  if (error) {
    return (
      <GradientBackground>
        <View style={styles.box}>
          <Text style={styles.title}>Verification failed</Text>
          <Text style={styles.error}>{error}</Text>
          <GlassButton
            title="Go to sign in"
            onPress={() => router.replace('/(auth)/login')}
            size="lg"
            fullWidth
            variant="dark"
          />
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <LoadingSpinner message={done ? 'Opening…' : 'Confirming your email…'} />
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.text.primary,
    marginBottom: 8,
  },
  error: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.error,
    marginBottom: 20,
    lineHeight: 20,
  },
});
