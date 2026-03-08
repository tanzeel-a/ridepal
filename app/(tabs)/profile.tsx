import React, { useState } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Colors, BorderRadius, FontSize, Spacing, Shadows } from '@/constants/theme';
import { useApp } from '@/contexts/AppContext';
import { saveFeedback } from '@/constants/storage';
import { Feedback } from '@/constants/types';
import { FEEDBACK_CATEGORIES } from '@/constants/mockData';

function StatCard({ icon, value, label, color }: any) {
  return (
    <View style={statStyles.card}>
      <View style={[statStyles.icon, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={statStyles.value}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

const statStyles = StyleSheet.create({
  card: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    ...Shadows.card,
    gap: 4,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
  },
  value: {
    fontSize: FontSize.xl,
    fontWeight: '800',
    color: Colors.heading,
  },
  label: {
    fontSize: FontSize.xs,
    color: Colors.body,
    textAlign: 'center',
    fontWeight: '500',
  },
});

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, updateUser } = useApp();
  const [editModal, setEditModal] = useState(false);
  const [feedbackModal, setFeedbackModal] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', phone: '', bio: '' });
  const [feedbackForm, setFeedbackForm] = useState({ rating: 5, category: FEEDBACK_CATEGORIES[0], message: '' });
  const [feedbackSent, setFeedbackSent] = useState(false);

  const openEdit = () => {
    setEditForm({ name: user?.name ?? '', phone: user?.phone ?? '', bio: user?.bio ?? '' });
    setEditModal(true);
  };

  const saveEdit = async () => {
    if (!user) return;
    await updateUser({ ...user, name: editForm.name, phone: editForm.phone, bio: editForm.bio });
    setEditModal(false);
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const submitFeedback = async () => {
    if (!feedbackForm.message.trim()) return;
    const fb: Feedback = {
      id: `fb_${Date.now()}`,
      rating: feedbackForm.rating,
      category: feedbackForm.category,
      message: feedbackForm.message,
      timestamp: new Date().toISOString(),
    };
    await saveFeedback(fb);
    setFeedbackSent(true);
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setTimeout(() => {
      setFeedbackModal(false);
      setFeedbackSent(false);
      setFeedbackForm({ rating: 5, category: FEEDBACK_CATEGORIES[0], message: '' });
    }, 2000);
  };

  if (!user) return null;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Text style={styles.headerTitle}>Profile</Text>
        <TouchableOpacity style={styles.editBtn} onPress={openEdit}>
          <Ionicons name="create-outline" size={18} color={Colors.primary} />
          <Text style={styles.editBtnText}>Edit</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={[styles.avatar, { backgroundColor: user.avatarColor }]}>
              <Text style={styles.avatarText}>{user.name.charAt(0)}</Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.name}>{user.name}</Text>
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={14} color="#F59E0B" />
                <Text style={styles.rating}>{user.rating.toFixed(1)}</Text>
                <Text style={styles.ratingCount}>· Verified Rider</Text>
              </View>
              <Text style={styles.joinDate}>
                Member since {new Date(user.joinedDate).toLocaleDateString('en', { month: 'long', year: 'numeric' })}
              </Text>
            </View>
          </View>
          {user.bio ? (
            <Text style={styles.bio}>&quot;{user.bio}&quot;</Text>
          ) : null}
          <View style={styles.contactRow}>
            <Ionicons name="mail-outline" size={14} color={Colors.body} />
            <Text style={styles.contactText}>{user.email}</Text>
          </View>
          <View style={styles.contactRow}>
            <Ionicons name="call-outline" size={14} color={Colors.body} />
            <Text style={styles.contactText}>{user.phone}</Text>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard icon="car-outline" value={user.ridesGiven} label="Rides Given" color={Colors.primary} />
          <StatCard icon="people-outline" value={user.ridesTaken} label="Rides Taken" color="#7C3AED" />
          <StatCard icon="leaf-outline" value={`${user.co2Saved}kg`} label="CO₂ Saved" color={Colors.success} />
        </View>

        {/* Vehicle */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Vehicle</Text>
            <TouchableOpacity onPress={openEdit}>
              <Text style={styles.seeAll}>Update</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.vehicleCard}>
            <View style={styles.vehicleIcon}>
              <Ionicons name="car-sport" size={28} color={Colors.primary} />
            </View>
            <View style={styles.vehicleInfo}>
              <Text style={styles.vehicleName}>{user.vehicle.year} {user.vehicle.make} {user.vehicle.model}</Text>
              <Text style={styles.vehicleDetail}>{user.vehicle.color} · {user.vehicle.licensePlate}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: Colors.primaryLight }]}>
              <Text style={[styles.badgeText, { color: Colors.primary }]}>Active</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>My Activity</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/my-rides')}>
              <View style={[styles.actionIcon, { backgroundColor: Colors.primaryLight }]}>
                <Ionicons name="calendar-outline" size={22} color={Colors.primary} />
              </View>
              <Text style={styles.actionLabel}>My Rides</Text>
              <Ionicons name="chevron-forward" size={16} color={Colors.placeholder} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/(tabs)/offer')}>
              <View style={[styles.actionIcon, { backgroundColor: Colors.successLight }]}>
                <Ionicons name="add-circle-outline" size={22} color={Colors.success} />
              </View>
              <Text style={styles.actionLabel}>Offer a Ride</Text>
              <Ionicons name="chevron-forward" size={16} color={Colors.placeholder} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/(tabs)/planner')}>
              <View style={[styles.actionIcon, { backgroundColor: '#FEE2E2' }]}>
                <Ionicons name="sparkles-outline" size={22} color="#EF4444" />
              </View>
              <Text style={styles.actionLabel}>AI Planner</Text>
              <Ionicons name="chevron-forward" size={16} color={Colors.placeholder} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Community Feedback */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Community</Text>
          <View style={styles.communityCard}>
            <View style={styles.communityTop}>
              <View style={styles.communityIcon}>
                <Ionicons name="chatbubble-ellipses-outline" size={24} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.communityTitle}>Share Your Feedback</Text>
                <Text style={styles.communitySub}>Help us improve Ridepal for everyone</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.feedbackBtn}
              onPress={() => setFeedbackModal(true)}
            >
              <Text style={styles.feedbackBtnText}>Give Feedback</Text>
              <Ionicons name="arrow-forward" size={16} color={Colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* App Version */}
        <View style={styles.appVersion}>
          <Text style={styles.appVersionText}>Ridepal v1.0.0</Text>
          <View style={[styles.badge, { backgroundColor: Colors.successLight }]}>
            <Ionicons name="leaf" size={10} color={Colors.success} />
            <Text style={[styles.badgeText, { color: Colors.success }]}>Carbon Neutral</Text>
          </View>
        </View>
      </ScrollView>

      {/* Edit Modal */}
      <Modal visible={editModal} animationType="slide" transparent presentationStyle="overFullScreen">
        <TouchableOpacity style={styles.modalBackdrop} onPress={() => setEditModal(false)} activeOpacity={1} />
        <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>Edit Profile</Text>

          <View style={styles.modalField}>
            <Text style={styles.modalLabel}>Full Name</Text>
            <TextInput
              style={styles.modalInput}
              value={editForm.name}
              onChangeText={v => setEditForm(p => ({ ...p, name: v }))}
              placeholder="Your name"
              placeholderTextColor={Colors.placeholder}
            />
          </View>
          <View style={styles.modalField}>
            <Text style={styles.modalLabel}>Phone</Text>
            <TextInput
              style={styles.modalInput}
              value={editForm.phone}
              onChangeText={v => setEditForm(p => ({ ...p, phone: v }))}
              placeholder="+1 (555) 000-0000"
              placeholderTextColor={Colors.placeholder}
              keyboardType="phone-pad"
            />
          </View>
          <View style={styles.modalField}>
            <Text style={styles.modalLabel}>Bio</Text>
            <TextInput
              style={[styles.modalInput, styles.modalTextarea]}
              value={editForm.bio}
              onChangeText={v => setEditForm(p => ({ ...p, bio: v }))}
              placeholder="Tell other riders about yourself..."
              placeholderTextColor={Colors.placeholder}
              multiline
              numberOfLines={3}
            />
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={saveEdit}>
            <Text style={styles.saveBtnText}>Save Changes</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      {/* Feedback Modal */}
      <Modal visible={feedbackModal} animationType="slide" transparent presentationStyle="overFullScreen">
        <TouchableOpacity style={styles.modalBackdrop} onPress={() => setFeedbackModal(false)} activeOpacity={1} />
        <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.modalHandle} />
          {feedbackSent ? (
            <View style={styles.feedbackSuccess}>
              <Ionicons name="checkmark-circle" size={56} color={Colors.success} />
              <Text style={styles.feedbackSuccessTitle}>Thank you! 🙏</Text>
              <Text style={styles.feedbackSuccessSub}>Your feedback helps us build a better community.</Text>
            </View>
          ) : (
            <>
              <Text style={styles.modalTitle}>Share Feedback</Text>

              {/* Star Rating */}
              <Text style={styles.modalLabel}>Overall Rating</Text>
              <View style={styles.stars}>
                {[1, 2, 3, 4, 5].map(s => (
                  <TouchableOpacity key={s} onPress={() => setFeedbackForm(p => ({ ...p, rating: s }))}>
                    <Ionicons
                      name={s <= feedbackForm.rating ? 'star' : 'star-outline'}
                      size={32}
                      color={s <= feedbackForm.rating ? '#F59E0B' : Colors.border}
                    />
                  </TouchableOpacity>
                ))}
              </View>

              {/* Category */}
              <Text style={[styles.modalLabel, { marginTop: Spacing.lg }]}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
                {FEEDBACK_CATEGORIES.map(c => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.categoryChip, feedbackForm.category === c && styles.categoryChipActive]}
                    onPress={() => setFeedbackForm(p => ({ ...p, category: c }))}
                  >
                    <Text style={[styles.categoryText, feedbackForm.category === c && styles.categoryTextActive]}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Message */}
              <View style={[styles.modalField, { marginTop: Spacing.lg }]}>
                <Text style={styles.modalLabel}>Your Message</Text>
                <TextInput
                  style={[styles.modalInput, styles.modalTextarea]}
                  value={feedbackForm.message}
                  onChangeText={v => setFeedbackForm(p => ({ ...p, message: v }))}
                  placeholder="Share your thoughts, ideas, or concerns..."
                  placeholderTextColor={Colors.placeholder}
                  multiline
                  numberOfLines={4}
                />
              </View>

              <TouchableOpacity
                style={[styles.saveBtn, !feedbackForm.message.trim() && styles.saveBtnDisabled]}
                onPress={submitFeedback}
                disabled={!feedbackForm.message.trim()}
              >
                <Text style={styles.saveBtnText}>Submit Feedback</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.heading,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  editBtnText: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: '600',
  },
  scroll: {
    padding: Spacing.xl,
    gap: Spacing.xl,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    ...Shadows.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.lg,
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: Colors.white,
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.heading,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  rating: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.heading,
  },
  ratingCount: {
    fontSize: FontSize.sm,
    color: Colors.body,
  },
  joinDate: {
    fontSize: FontSize.xs,
    color: Colors.placeholder,
    marginTop: 4,
  },
  bio: {
    fontSize: FontSize.md,
    color: Colors.body,
    fontStyle: 'italic',
    lineHeight: 22,
    marginBottom: Spacing.md,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 6,
  },
  contactText: {
    fontSize: FontSize.sm,
    color: Colors.body,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  section: {
    gap: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.heading,
  },
  seeAll: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: '600',
  },
  vehicleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    ...Shadows.card,
    gap: Spacing.md,
  },
  vehicleIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  vehicleInfo: {
    flex: 1,
  },
  vehicleName: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.heading,
  },
  vehicleDetail: {
    fontSize: FontSize.sm,
    color: Colors.body,
    marginTop: 2,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  badgeText: {
    fontSize: FontSize.xs,
    fontWeight: '600',
  },
  actionsGrid: {
    gap: Spacing.sm,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    ...Shadows.card,
    gap: Spacing.md,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionLabel: {
    flex: 1,
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.heading,
  },
  communityCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    ...Shadows.card,
    gap: Spacing.md,
  },
  communityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  communityIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  communityTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.heading,
  },
  communitySub: {
    fontSize: FontSize.sm,
    color: Colors.body,
    marginTop: 2,
  },
  feedbackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.md,
    paddingVertical: 12,
  },
  feedbackBtnText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.primary,
  },
  appVersion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingBottom: Spacing.xl,
  },
  appVersionText: {
    fontSize: FontSize.sm,
    color: Colors.placeholder,
  },
  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
  },
  modalSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.xl,
    maxHeight: '85%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: BorderRadius.full,
    alignSelf: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  modalTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.heading,
    marginBottom: Spacing.xl,
  },
  modalField: {
    marginBottom: Spacing.lg,
  },
  modalLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.heading,
    marginBottom: Spacing.sm,
  },
  modalInput: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
    fontSize: FontSize.md,
    color: Colors.heading,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  modalTextarea: {
    textAlignVertical: 'top',
    height: 80,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: Spacing.sm,
    ...Shadows.button,
  },
  saveBtnDisabled: {
    backgroundColor: Colors.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  saveBtnText: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.white,
  },
  stars: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  categoryScroll: {
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  categoryChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  categoryChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryText: {
    fontSize: FontSize.sm,
    color: Colors.body,
    fontWeight: '500',
  },
  categoryTextActive: {
    color: Colors.white,
  },
  feedbackSuccess: {
    alignItems: 'center',
    paddingVertical: Spacing.xxxl,
    gap: Spacing.md,
  },
  feedbackSuccessTitle: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: Colors.heading,
  },
  feedbackSuccessSub: {
    fontSize: FontSize.md,
    color: Colors.body,
    textAlign: 'center',
    lineHeight: 22,
  },
});
