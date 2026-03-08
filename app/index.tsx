import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '@fastshot/auth';
import { getOnboardingSeen } from '@/constants/storage';
import { Colors } from '@/constants/theme';

export default function Index() {
  const { user, isLoading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    getOnboardingSeen().then(val => {
      setSeen(val);
      setLoading(false);
    });
  }, []);

  // Wait for BOTH auth state resolution AND onboarding check to finish.
  // This prevents the AuthRedirectHandler's router.replace() from racing
  // with our <Redirect>, which was causing 'state.stale' navigation errors.
  if (loading || authLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.white }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!seen) {
    return <Redirect href="/onboarding" />;
  }

  // Route based on auth state to prevent the double-redirect race:
  // Previously, we always redirected to /(tabs)/home, and then the
  // AuthRedirectHandler would immediately redirect unauthenticated users
  // to /(auth)/login, causing the 'state.stale' error.
  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  return <Redirect href="/(tabs)/home" />;
}
