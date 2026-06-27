import { useEffect } from 'react';
import { Redirect } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { LoadingSpinner } from '@/components/ui/EmptyState';
import { GradientBackground } from '@/components/layout/GradientBackground';

export default function Index() {
  const { isAuthenticated, isInitializing, user } = useAuthStore();

  if (isInitializing) {
    return (
      <GradientBackground>
        <LoadingSpinner message="Loading Worker Shift..." />
      </GradientBackground>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (user?.role === 'admin' || user?.role === 'super_admin') {
    return <Redirect href="/(admin)" />;
  }

  return <Redirect href="/(staff)" />;
}
