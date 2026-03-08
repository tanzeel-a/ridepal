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
import { Link } from 'expo-router';
import { useAuth } from '@fastshot/auth';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontSize, Spacing, BorderRadius, MonoFont } from '@/constants/theme';
import CartesianBackground from '@/components/CartesianBackground';

export default function SignUpScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const { signUpWithEmail, isLoading, error, pendingEmailVerification } = useAuth();
  const insets = useSafeAreaInsets();

  const handleSignUp = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter email and password');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }
    const result = await signUpWithEmail(email, password);
    if (result?.emailConfirmationRequired) {
      Alert.alert('Check Email', `A verification link was sent to ${result.email}`);
    }
  };

  if (pendingEmailVerification) {
    return (
      <View style={styles.root}>
        <CartesianBackground />
        <View style={styles.centeredContent}>
          <View style={styles.successBox}>
            <Ionicons name="mail-outline" size={48} color={Colors.primary} />
            <Text style={styles.successTitle}>CHECK_EMAIL</Text>
            <Text style={styles.successText}>Verification link sent. Please check your inbox.</Text>
            <Link href="/(auth)/login" style={styles.backLink}>
              <Text style={styles.backLinkText}>← back_to_login()</Text>
            </Link>
          </View>
        </View>
      </View>
    );
  }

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
          <View style={styles.header}>
            <Text style={styles.title}>REGISTER</Text>
            <Text style={styles.coordLabel}>{'// new_user.init()</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>CREATE_ACCOUNT</Text>

            <Text style={styles.label}>EMAIL</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="mail-outline" size={16} color={Colors.muted} />
              <TextInput
                style={styles.input}
                placeholder="user@domain.com"
                placeholderTextColor={Colors.placeholder}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                autoCorrect={false}
              />
            </View>

            <Text style={styles.label}>PASSWORD</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed-outline" size={16} color={Colors.muted} />
              <TextInput
                style={styles.input}
                placeholder="min. 6 characters"
                placeholderTextColor={Colors.placeholder}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
              />
              <TouchableOpacity onPress={() => setShowPass(v => !v)}>
                <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={16} color={Colors.muted} />
              </TouchableOpacity>
            </View>

            {error && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={14} color={Colors.error} />
                <Text style={styles.errorText}>{error.message}</Text>
              </View>
            )}

            <TouchableOpacity style={styles.signUpBtn} onPress={handleSignUp} disabled={isLoading} activeOpacity={0.85}>
              <Text style={styles.signUpText}>{isLoading ? 'CREATING...' : 'CREATE_ACCOUNT →'}</Text>
            </TouchableOpacity>
          </View>

          <Link href="/(auth)/login" style={styles.loginLink}>
            <Text style={styles.loginText}>
              Have an account? <Text style={{ color: Colors.primary, fontFamily: MonoFont }}>login()</Text>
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
  centeredContent: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  successBox: { alignItems: 'center', gap: 12 },
  successTitle: {
    fontFamily: MonoFont,
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.heading,
    marginTop: 16,
  },
  successText: {
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    color: Colors.body,
    textAlign: 'center',
  },
  backLink: { marginTop: 16 },
  backLinkText: {
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    color: Colors.primary,
  },
  header: { alignItems: 'center', marginBottom: 32 },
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
  signUpBtn: {
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 20,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 5,
  },
  signUpText: {
    fontFamily: MonoFont,
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.white,
    letterSpacing: 1,
  },
  loginLink: { marginTop: 24, alignSelf: 'center' },
  loginText: {
    fontSize: FontSize.sm,
    color: Colors.body,
    textAlign: 'center',
  },
});
