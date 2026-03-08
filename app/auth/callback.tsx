import { useState } from 'react';
import { AuthCallbackPage } from '@fastshot/auth';
import { supabase } from '@/lib/supabase';
import { Redirect } from 'expo-router';

export default function Callback() {
  const [redirectTo, setRedirectTo] = useState<string | null>(null);

  // Use declarative Redirect instead of router.replace() to avoid
  // "state.stale" navigation errors when the navigator isn't fully mounted yet.
  if (redirectTo) {
    return <Redirect href={redirectTo as any} />;
  }

  return (
    <AuthCallbackPage
      supabaseClient={supabase}
      onSuccess={() => setRedirectTo('/(tabs)/home')}
      onError={(error) =>
        setRedirectTo(`/(auth)/login?error=${encodeURIComponent(error?.message ?? 'Authentication failed')}`)
      }
      loadingText="Completing sign in..."
    />
  );
}
