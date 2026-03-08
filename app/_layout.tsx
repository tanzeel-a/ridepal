import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppProvider } from '@/contexts/AppContext';
import { AuthProvider } from '@fastshot/auth';
import { supabase } from '@/lib/supabase';
import { useEffect } from 'react';
import { adapty } from 'react-native-adapty';

function AdaptyInit() {
  useEffect(() => {
    adapty
      .activate(process.env.EXPO_PUBLIC_ADAPTY_API_KEY ?? 'public_live_ridepal_key', {
        __ignoreActivationOnFastRefresh: __DEV__,
      })
      .catch(() => {
        // Mock mode in dev
      });
  }, []);
  return null;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider
          supabaseClient={supabase}
          routes={{
            login: '/(auth)/login',
            afterLogin: '/(tabs)/home',
          }}
        >
          <AdaptyInit />
          <AppProvider>
            <Stack
              screenOptions={{
                headerShown: false,
                animation: 'slide_from_right',
                contentStyle: { backgroundColor: '#F0F0F0' },
              }}
            >
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="(auth)" options={{ headerShown: false }} />
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen
                name="ride/[id]"
                options={{ headerShown: false, animation: 'slide_from_right' }}
              />
              <Stack.Screen
                name="my-rides"
                options={{ headerShown: false, animation: 'slide_from_right' }}
              />
              <Stack.Screen
                name="auth/callback"
                options={{ headerShown: false }}
              />
            </Stack>
          </AppProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
