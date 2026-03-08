import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Alert,
} from 'react-native';
import { Link } from 'expo-router';
import { useAuth } from '@fastshot/auth';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontSize, BorderRadius, MonoFont } from '@/constants/theme';
import CartesianBackground from '@/components/CartesianBackground';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const { resetPassword, isLoading, error, pendingPasswordReset } = useAuth();
  const insets = useSafeAreaInsets();

  const handleReset = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email');
      return;
    }
    await resetPassword(email);
  };

  if (pendingPasswordReset) {
    return (
      <View style={styles.root}>
        <CartesianBackground />
        <View style={[styles.centeredContent, { paddingTop: insets.top }]}>
          <View style={styles.successBox}>
            <Ionicons name="checkmark-circle" size={56} color={Colors.accent} />
            <Text style={styles.successTitle}>EMAIL_SENT</Text>
            <Text style={styles.successText}>Check your inbox for reset instructions.</Text>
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
      <View style={[styles.container, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 20 }]}>
        <Link href="/(auth)/login" style={styles.back}>
          <Ionicons name="chevron-back" size={20} color={Colors.heading} />
          <Text style={styles.backText}>back</Text>
        </Link>

        <Text style={styles.title}>RESET_PWD</Text>
        <Text style={styles.coordLabel}>{'// password.reset(email)'}</Text>

        <View style={styles.card}>
          <Text style={styles.cardDesc}>
            {'Enter your email and we\'ll send a reset link.'}
          </Text>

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
            />
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error.message}</Text>
            </View>
          )}

          <TouchableOpacity style={styles.resetBtn} onPress={handleReset} disabled={isLoading}>
            <Text style={styles.resetText}>{isLoading ? 'SENDING...' : 'SEND_RESET →'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, paddingHorizontal: 24 },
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
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 32,
  },
  backText: {
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    color: Colors.heading,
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
    marginBottom: 32,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardDesc: {
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    color: Colors.body,
    marginBottom: 8,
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
    backgroundColor: Colors.errorLight,
    borderRadius: BorderRadius.sm,
    padding: 10,
    marginTop: 12,
  },
  errorText: {
    fontSize: FontSize.xs,
    color: Colors.error,
    fontFamily: MonoFont,
  },
  resetBtn: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 20,
  },
  resetText: {
    fontFamily: MonoFont,
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.white,
    letterSpacing: 1,
  },
});
