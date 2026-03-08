import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Platform,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontSize, BorderRadius, MonoFont, Spacing } from '@/constants/theme';

interface MatchIDModalProps {
  visible: boolean;
  matchCode: string;
  matchName: string;
  destination: string;
  meetingPoint?: string;
  fareEstimate?: number;
  splitAmount?: number;
  currency?: string;
  onConfirm: (code: string) => void;
  onClose: () => void;
}

export default function MatchIDModal({
  visible,
  matchCode,
  matchName,
  destination,
  meetingPoint,
  fareEstimate,
  splitAmount,
  currency = 'USD',
  onConfirm,
  onClose,
}: MatchIDModalProps) {
  const [enteredCode, setEnteredCode] = useState('');
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleVerify = () => {
    if (enteredCode.length !== 4) {
      setError('Enter 4-digit code');
      shake();
      return;
    }
    if (enteredCode === matchCode) {
      setVerified(true);
      setError('');
      setTimeout(() => onConfirm(enteredCode), 1000);
    } else {
      setError('Invalid code. Try again.');
      shake();
      setEnteredCode('');
    }
  };

  const handleClose = () => {
    setEnteredCode('');
    setError('');
    setVerified(false);
    onClose();
  };

  const formatCurrency = (amount: number, curr: string) => {
    if (curr === 'INR') return `₹${amount.toFixed(0)}`;
    if (curr === 'EUR') return `€${amount.toFixed(2)}`;
    if (curr === 'GBP') return `£${amount.toFixed(2)}`;
    return `$${amount.toFixed(2)}`;
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[styles.modal, { transform: [{ translateX: shakeAnim }] }]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.matchIcon}>
                <Ionicons name="git-network-outline" size={18} color={Colors.accent} />
              </View>
              <Text style={styles.title}>MATCH_FOUND</Text>
            </View>
            <TouchableOpacity onPress={handleClose}>
              <Ionicons name="close" size={20} color={Colors.muted} />
            </TouchableOpacity>
          </View>

          {/* Match Info */}
          <View style={styles.matchInfo}>
            <View style={styles.infoRow}>
              <Text style={styles.label}>RIDER</Text>
              <Text style={styles.value}>{matchName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>DEST</Text>
              <Text style={styles.value}>{destination}</Text>
            </View>
            {meetingPoint && (
              <View style={styles.infoRow}>
                <Text style={styles.label}>MEET</Text>
                <Text style={[styles.value, { color: Colors.accent }]}>{meetingPoint}</Text>
              </View>
            )}
            {fareEstimate !== undefined && (
              <View style={styles.fareRow}>
                <View style={styles.fareItem}>
                  <Text style={styles.label}>TOTAL_FARE</Text>
                  <Text style={styles.fareValue}>{formatCurrency(fareEstimate, currency)}</Text>
                </View>
                {splitAmount !== undefined && (
                  <View style={styles.fareItem}>
                    <Text style={styles.label}>YOUR_SHARE</Text>
                    <Text style={[styles.fareValue, { color: Colors.accent }]}>
                      {formatCurrency(splitAmount, currency)}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Code Section */}
          <View style={styles.codeSection}>
            <Text style={styles.codeLabel}>
              {verified ? '✓ MATCH_VERIFIED' : 'ENTER_MATCH_CODE'}
            </Text>
            {verified ? (
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark-circle" size={40} color={Colors.accent} />
                <Text style={styles.verifiedText}>CONNECTED</Text>
              </View>
            ) : (
              <>
                <TextInput
                  style={styles.codeInput}
                  value={enteredCode}
                  onChangeText={(t) => {
                    setError('');
                    setEnteredCode(t.replace(/[^0-9]/g, '').slice(0, 4));
                  }}
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholder="- - - -"
                  placeholderTextColor={Colors.placeholder}
                  textAlign="center"
                />
                {error ? <Text style={styles.errorText}>{error}</Text> : null}
                <TouchableOpacity style={styles.verifyBtn} onPress={handleVerify}>
                  <Text style={styles.verifyText}>VERIFY_CODE →</Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          {/* Your Code hint */}
          <View style={styles.hintBox}>
            <Ionicons name="information-circle-outline" size={14} color={Colors.muted} />
            <Text style={styles.hintText}>
              Share your code <Text style={{ fontWeight: '700', color: Colors.heading }}>{matchCode}</Text> with your match partner.
            </Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modal: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    width: '100%',
    maxWidth: 380,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 12,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.background,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  matchIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.accentLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontFamily: MonoFont,
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.heading,
    letterSpacing: 1,
  },
  matchInfo: {
    padding: 20,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  label: {
    fontFamily: MonoFont,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.muted,
    letterSpacing: 1.5,
    width: 56,
  },
  value: {
    flex: 1,
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    color: Colors.heading,
    fontWeight: '600',
  },
  fareRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
  },
  fareItem: {
    flex: 1,
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 10,
  },
  fareValue: {
    fontFamily: MonoFont,
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.heading,
    marginTop: 2,
  },
  codeSection: {
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  codeLabel: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.muted,
    letterSpacing: 2,
  },
  codeInput: {
    width: 180,
    height: 60,
    borderWidth: 2,
    borderColor: Colors.primary,
    borderRadius: 12,
    fontFamily: MonoFont,
    fontSize: 32,
    fontWeight: '700',
    color: Colors.heading,
    textAlign: 'center',
    letterSpacing: 12,
    backgroundColor: Colors.background,
  },
  errorText: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.error,
  },
  verifyBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 32,
    marginTop: 4,
  },
  verifyText: {
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.white,
    letterSpacing: 1,
  },
  verifiedBadge: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  verifiedText: {
    fontFamily: MonoFont,
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 2,
  },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.background,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  hintText: {
    flex: 1,
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.muted,
    lineHeight: 18,
  },
});
