import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Modal,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@fastshot/auth';
import { Colors, FontSize, MonoFont } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import CartesianBackground from '@/components/CartesianBackground';
import PaywallModal from '@/components/PaywallModal';
import { adapty } from 'react-native-adapty';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const [ridesUsed, setRidesUsed] = useState(0);
  const [isPremium, setIsPremium] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [editModal, setEditModal] = useState(false);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    if (user) {
      loadProfile();
    }
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;
    try {
      const { data: counter } = await supabase
        .from('ride_counters')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (counter) {
        setRidesUsed(counter.rides_used ?? 0);
        setIsPremium(counter.is_premium ?? false);
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', user.id)
        .single();

      if (profile?.display_name) {
        setDisplayName(profile.display_name);
      } else {
        setDisplayName(user.email?.split('@')[0] ?? 'User');
      }

      // Check premium via Adapty
      const adaptyProfile = await adapty.getProfile();
      const active = adaptyProfile?.accessLevels?.['premium']?.isActive ?? false;
      setIsPremium(active);
    } catch {
      setDisplayName(user?.email?.split('@')[0] ?? 'User');
    }
  };

  const handleSaveName = async () => {
    if (!user) return;
    try {
      await supabase
        .from('profiles')
        .upsert({ id: user.id, display_name: editName }, { onConflict: 'id' });
      setDisplayName(editName);
      setEditModal(false);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch {
      Alert.alert('Error', 'Could not save profile');
    }
  };

  const handleSignOut = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
        },
      },
    ]);
  };

  const freeRidesLeft = Math.max(0, 10 - ridesUsed);
  const freePercentage = Math.min(100, (ridesUsed / 10) * 100);
  const userInitial = displayName?.[0]?.toUpperCase() ?? '?';
  const avatarColors = ['#0066FF', '#00D4AA', '#FF6B6B', '#FFB820', '#9B59B6'];
  const avatarColor = avatarColors[(displayName?.charCodeAt(0) ?? 0) % avatarColors.length];

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <CartesianBackground />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 80 }]}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerLabel}>USER_PROFILE</Text>
            <Text style={styles.headerCoord}>{'// '}{user?.email ?? 'guest'}</Text>
          </View>
          <TouchableOpacity style={styles.editBtn} onPress={() => {
            setEditName(displayName);
            setEditModal(true);
          }}>
            <Ionicons name="create-outline" size={16} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
              <Text style={styles.avatarText}>{userInitial}</Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.displayName}>{displayName.toUpperCase()}</Text>
              <Text style={styles.emailText}>{user?.email}</Text>
              <View style={styles.statusRow}>
                {isPremium ? (
                  <View style={[styles.badge, { backgroundColor: Colors.accentLight }]}>
                    <Ionicons name="flash" size={10} color={Colors.accent} />
                    <Text style={[styles.badgeText, { color: Colors.accent }]}>PREMIUM</Text>
                  </View>
                ) : (
                  <View style={[styles.badge, { backgroundColor: Colors.primaryLight }]}>
                    <Text style={[styles.badgeText, { color: Colors.primary }]}>FREE_TIER</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </View>

        {/* Ride Counter */}
        <View style={styles.counterCard}>
          <View style={styles.counterHeader}>
            <Text style={styles.counterLabel}>RIDE_COUNTER</Text>
            <Text style={styles.counterValue}>
              {isPremium ? '∞' : `${ridesUsed}/10`}
            </Text>
          </View>
          {!isPremium && (
            <>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${freePercentage}%` }]} />
              </View>
              <Text style={styles.counterSubtext}>
                {freeRidesLeft > 0
                  ? `${freeRidesLeft} free fare-splits remaining`
                  : 'Free rides exhausted — upgrade to continue'}
              </Text>
            </>
          )}
          {isPremium && (
            <Text style={styles.counterSubtext}>Unlimited fare-splits active</Text>
          )}
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{ridesUsed}</Text>
            <Text style={styles.statLabel}>TOTAL_RIDES</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: Colors.accent }]}>
              {isPremium ? '∞' : `${freeRidesLeft}`}
            </Text>
            <Text style={styles.statLabel}>RIDES_LEFT</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: Colors.primary }]}>
              {isPremium ? '●' : '○'}
            </Text>
            <Text style={styles.statLabel}>PREMIUM</Text>
          </View>
        </View>

        {/* Upgrade Section */}
        {!isPremium && (
          <TouchableOpacity style={styles.upgradeCard} onPress={() => setShowPaywall(true)}>
            <View style={styles.upgradeLeft}>
              <Ionicons name="flash" size={22} color={Colors.accent} />
              <View>
                <Text style={styles.upgradeTitle}>UPGRADE_PLAN</Text>
                <Text style={styles.upgradeSub}>
                  {isPremium ? 'Unlimited splits active' : 'India: ₹100/mo · Global: $1.99/mo'}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.muted} />
          </TouchableOpacity>
        )}

        {/* Quick Actions */}
        <View style={styles.actionsSection}>
          <Text style={styles.sectionLabel}>QUICK_ACTIONS</Text>
          <View style={styles.actionList}>
            <TouchableOpacity style={styles.actionRow} onPress={() => { try { router.push('/my-rides'); } catch { /* nav guard */ } }}>
              <View style={[styles.actionIcon, { backgroundColor: Colors.primaryLight }]}>
                <Ionicons name="calendar-outline" size={18} color={Colors.primary} />
              </View>
              <Text style={styles.actionLabel}>MY_RIDES</Text>
              <Ionicons name="chevron-forward" size={14} color={Colors.muted} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionRow} onPress={() => { try { router.push('/(tabs)/home'); } catch { /* nav guard */ } }}>
              <View style={[styles.actionIcon, { backgroundColor: Colors.accentLight }]}>
                <Ionicons name="radio-outline" size={18} color={Colors.accent} />
              </View>
              <Text style={styles.actionLabel}>RADAR_VIEW</Text>
              <Ionicons name="chevron-forward" size={14} color={Colors.muted} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionRow} onPress={() => { try { router.push('/(tabs)/planner'); } catch { /* nav guard */ } }}>
              <View style={[styles.actionIcon, { backgroundColor: '#EEF' }]}>
                <Ionicons name="sparkles-outline" size={18} color="#6666FF" />
              </View>
              <Text style={styles.actionLabel}>AI_PLANNER</Text>
              <Ionicons name="chevron-forward" size={14} color={Colors.muted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Sign Out */}
        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={18} color={Colors.error} />
          <Text style={styles.signOutText}>SIGN_OUT</Text>
        </TouchableOpacity>

        {/* Version */}
        <Text style={styles.version}>{'// ridepal v2.0 · fare-split edition'}</Text>
      </ScrollView>

      {/* Edit Name Modal */}
      <Modal visible={editModal} animationType="slide" transparent presentationStyle="overFullScreen">
        <TouchableOpacity style={styles.modalBackdrop} onPress={() => setEditModal(false)} activeOpacity={1} />
        <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>EDIT_DISPLAY_NAME</Text>
          <View style={styles.modalField}>
            <Text style={styles.modalLabel}>DISPLAY_NAME</Text>
            <TextInput
              style={styles.modalInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="your_name"
              placeholderTextColor={Colors.placeholder}
              autoCapitalize="none"
            />
          </View>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSaveName}>
            <Text style={styles.saveBtnText}>SAVE_CHANGES →</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      {/* Paywall Modal */}
      <PaywallModal
        visible={showPaywall}
        ridesUsed={ridesUsed}
        isIndia={false}
        onSuccess={() => {
          setIsPremium(true);
          setShowPaywall(false);
        }}
        onClose={() => setShowPaywall(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    paddingHorizontal: 16,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  headerLabel: {
    fontFamily: MonoFont,
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.heading,
    letterSpacing: 2,
  },
  headerCoord: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.coordText,
    marginTop: 2,
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.border,
  },
  avatarText: {
    fontFamily: MonoFont,
    fontSize: 28,
    fontWeight: '700',
    color: Colors.white,
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  displayName: {
    fontFamily: MonoFont,
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.heading,
    letterSpacing: 2,
  },
  emailText: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.muted,
  },
  statusRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontFamily: MonoFont,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  counterCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  counterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  counterLabel: {
    fontFamily: MonoFont,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.muted,
    letterSpacing: 1.5,
  },
  counterValue: {
    fontFamily: MonoFont,
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.heading,
  },
  progressTrack: {
    height: 6,
    backgroundColor: Colors.background,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 3,
  },
  counterSubtext: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.muted,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statValue: {
    fontFamily: MonoFont,
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.heading,
  },
  statLabel: {
    fontFamily: MonoFont,
    fontSize: 9,
    color: Colors.muted,
    letterSpacing: 1.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  upgradeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.accentLight,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: Colors.accent,
  },
  upgradeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  upgradeTitle: {
    fontFamily: MonoFont,
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.heading,
  },
  upgradeSub: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.muted,
    marginTop: 2,
  },
  actionsSection: {
    gap: 10,
  },
  sectionLabel: {
    fontFamily: MonoFont,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.muted,
    letterSpacing: 2,
  },
  actionList: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionLabel: {
    flex: 1,
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.heading,
    letterSpacing: 0.5,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.errorLight,
    borderRadius: 12,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.error + '40',
  },
  signOutText: {
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.error,
    letterSpacing: 1,
  },
  version: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.coordText,
    textAlign: 'center',
    paddingBottom: 8,
  },
  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 24,
    maxHeight: '60%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  modalTitle: {
    fontFamily: MonoFont,
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.heading,
    letterSpacing: 1,
    marginBottom: 20,
  },
  modalField: {
    marginBottom: 16,
  },
  modalLabel: {
    fontFamily: MonoFont,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.muted,
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  modalInput: {
    fontFamily: MonoFont,
    backgroundColor: Colors.background,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: FontSize.md,
    color: Colors.heading,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnText: {
    fontFamily: MonoFont,
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.white,
    letterSpacing: 1,
  },
  coordText: {
    color: Colors.coordText,
  },
});
