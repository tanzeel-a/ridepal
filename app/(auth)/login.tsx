import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
  Alert,
} from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@fastshot/auth';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontSize, BorderRadius, MonoFont } from '@/constants/theme';
import CartesianBackground from '@/components/CartesianBackground';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const { signInWithGoogle, signInWithApple, signInWithEmail, isLoading, error, clearError } = useAuth();
  const insets = useSafeAreaInsets();

  // Capture error message passed via URL (e.g., from auth/callback on OAuth failure)
  const { error: urlErrorParam } = useLocalSearchParams<{ error?: string }>();

  // Show the most relevant error: local state > auth hook error > URL param
  const displayError = localError ?? error?.message ?? (urlErrorParam ? decodeURIComponent(urlErrorParam) : null);

  const clearAllErrors = () => {
    setLocalError(null);
    clearError();
  };

  const handleGoogleLogin = async () => {
    clearAllErrors();
    try {
      await signInWithGoogle();
    } catch (e: any) {
      // User cancelled or network error — show friendly message
      const msg: string = e?.message ?? '';
      if (!msg.toLowerCase().includes('cancel')) {
        setLocalError(msg || 'Google sign-in failed. Please try again.');
      }
      // If cancelled, stay silent — user chose to dismiss
    }
  };

  const handleAppleLogin = async () => {
    clearAllErrors();
    try {
      await signInWithApple();
    } catch (e: any) {
      const msg: string = e?.message ?? '';
      if (!msg.toLowerCase().includes('cancel')) {
        setLocalError(msg || 'Apple sign-in failed. Please try again.');
      }
    }
  };

  const handleEmailLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter email and password');
      return;
    }
    clearAllErrors();
    try {
      await signInWithEmail(email, password);
    } catch (e: any) {
      setLocalError(e?.message || 'Sign-in failed. Please check your credentials.');
    }
  };

  return (
    <View style={styles.root}>
      <CartesianBackground />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 20 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo / Header */}
          <View style={styles.header}>
            <View style={styles.logoBox}>
              <Text style={styles.logoText}>RP</Text>
            </View>
            <Text style={styles.title}>RIDEPAL</Text>
            <Text style={styles.coordLabel}>{'// fare-splitting utility v2.0'}</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>SIGN_IN</Text>
            <Text style={styles.coordLabel}>{`{ auth: 'required' }`}</Text>

            {/* Social */}
            <TouchableOpacity
              style={styles.socialBtn}
              onPress={handleGoogleLogin}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              <Ionicons name="logo-google" size={20} color={Colors.heading} />
              <Text style={styles.socialText}>Continue with Google</Text>
            </TouchableOpacity>

            {Platform.OS === 'ios' && (
              <TouchableOpacity
                style={[styles.socialBtn, styles.appleBtn]}
                onPress={handleAppleLogin}
                disabled={isLoading}
                activeOpacity={0.8}
              >
                <Ionicons name="logo-apple" size={20} color={Colors.white} />
                <Text style={[styles.socialText, { color: Colors.white }]}>Continue with Apple</Text>
              </TouchableOpacity>
            )}

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Email */}
            <Text style={styles.label}>EMAIL</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="mail-outline" size={16} color={Colors.muted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="user@domain.com"
                placeholderTextColor={Colors.placeholder}
                value={email}
                onChangeText={(v) => { setEmail(v); if (localError) setLocalError(null); }}
                autoCapitalize="none"
                keyboardType="email-address"
                autoCorrect={false}
              />
            </View>

            <Text style={styles.label}>PASSWORD</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed-outline" size={16} color={Colors.muted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={Colors.placeholder}
                value={password}
                onChangeText={(v) => { setPassword(v); if (localError) setLocalError(null); }}
                secureTextEntry={!showPass}
              />
              <TouchableOpacity onPress={() => setShowPass(v => !v)}>
                <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={16} color={Colors.muted} />
              </TouchableOpacity>
            </View>

            {/* Error display — shown for auth errors, URL errors, or local errors */}
            {displayError ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={14} color={Colors.error} />
                <Text style={styles.errorText}>{displayError}</Text>
                <TouchableOpacity onPress={clearAllErrors} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name="close-circle-outline" size={14} color={Colors.error} />
                </TouchableOpacity>
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.signInBtn, isLoading && styles.signInBtnDisabled]}
              onPress={handleEmailLogin}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              <Text style={styles.signInText}>{isLoading ? 'LOADING...' : 'SIGN_IN →'}</Text>
            </TouchableOpacity>

            <Link href="/(auth)/forgot-password" style={styles.forgotLink}>
              <Text style={styles.forgotText}>forgot_password()</Text>
            </Link>
          </View>

          <Link href="/(auth)/signup" style={styles.signupLink}>
            <Text style={styles.signupText}>
              No account? <Text style={{ color: Colors.primary, fontFamily: MonoFont }}>register()</Text>
            </Text>
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 24 },
  header: { alignItems: 'center', marginBottom: 32 },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  logoText: {
    fontFamily: MonoFont,
    fontSize: 26,
    fontWeight: '700',
    color: Colors.white,
  },
  title: {
    fontFamily: MonoFont,
    fontSize: 28,
    fontWeight: '700',
    color: Colors.heading,
    letterSpacing: 4,
  },
  coordLabel: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.coordText,
    marginTop: 4,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  cardTitle: {
    fontFamily: MonoFont,
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.heading,
    marginBottom: 4,
  },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingVertical: 12,
    marginTop: 16,
    backgroundColor: Colors.surface,
  },
  appleBtn: {
    backgroundColor: Colors.heading,
    borderColor: Colors.heading,
    marginTop: 10,
  },
  socialText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.heading,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.muted,
  },
  label: {
    fontFamily: MonoFont,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.muted,
    letterSpacing: 1.5,
    marginBottom: 6,
    marginTop: 14,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.inputBg,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    gap: 8,
  },
  inputIcon: {},
  input: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.heading,
    fontFamily: MonoFont,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.errorLight,
    borderRadius: BorderRadius.sm,
    padding: 10,
    marginTop: 12,
  },
  errorText: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.error,
    fontFamily: MonoFont,
  },
  signInBtn: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 20,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 5,
  },
  signInBtnDisabled: {
    opacity: 0.6,
    shadowOpacity: 0.1,
  },
  signInText: {
    fontFamily: MonoFont,
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.white,
    letterSpacing: 1,
  },
  forgotLink: { marginTop: 16, alignSelf: 'center' },
  forgotText: {
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    color: Colors.muted,
    textDecorationLine: 'underline',
  },
  signupLink: { marginTop: 24, alignSelf: 'center' },
  signupText: {
    fontSize: FontSize.sm,
    color: Colors.body,
    textAlign: 'center',
  },
});
