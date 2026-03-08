import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Colors, BorderRadius, FontSize, Spacing, Shadows } from '@/constants/theme';
import { OfferFormData, Ride } from '@/constants/types';
import { useApp } from '@/contexts/AppContext';
import { AVATAR_COLORS } from '@/constants/mockData';

const TOTAL_STEPS = 4;

const DEFAULT_FORM: OfferFormData = {
  from: '',
  to: '',
  date: '',
  time: '',
  seats: 2,
  price: 10,
  notes: '',
  isEco: false,
};

function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <View style={stepStyles.container}>
      {Array.from({ length: total }).map((_, i) => (
        <React.Fragment key={i}>
          <View style={[stepStyles.step, i < current && stepStyles.stepDone, i === current - 1 && stepStyles.stepActive]}>
            {i < current - 1 ? (
              <Ionicons name="checkmark" size={14} color={Colors.white} />
            ) : (
              <Text style={[stepStyles.num, i === current - 1 && stepStyles.numActive]}>{i + 1}</Text>
            )}
          </View>
          {i < total - 1 && (
            <View style={[stepStyles.line, i < current - 1 && stepStyles.lineDone]} />
          )}
        </React.Fragment>
      ))}
    </View>
  );
}

const stepStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
  },
  step: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.card,
    borderWidth: 2,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  stepDone: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  num: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.body,
  },
  numActive: {
    color: Colors.white,
  },
  line: {
    flex: 1,
    height: 2,
    backgroundColor: Colors.border,
  },
  lineDone: {
    backgroundColor: Colors.success,
  },
});

function FormField({ label, value, onChangeText, placeholder, keyboardType, multiline, icon }: any) {
  return (
    <View style={fieldStyles.container}>
      <Text style={fieldStyles.label}>{label}</Text>
      <View style={fieldStyles.inputWrapper}>
        {icon && <Ionicons name={icon} size={18} color={Colors.placeholder} style={fieldStyles.icon} />}
        <TextInput
          style={[fieldStyles.input, multiline && fieldStyles.multiline, icon && fieldStyles.inputWithIcon]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.placeholder}
          keyboardType={keyboardType}
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
        />
      </View>
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  container: { marginBottom: Spacing.lg },
  label: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.heading,
    marginBottom: Spacing.xs,
  },
  inputWrapper: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  icon: {
    paddingLeft: Spacing.md,
  },
  input: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
    fontSize: FontSize.md,
    color: Colors.heading,
  },
  inputWithIcon: {
    paddingLeft: Spacing.xs,
  },
  multiline: {
    paddingTop: 13,
    textAlignVertical: 'top',
    height: 80,
  },
});

export default function OfferScreen() {
  const insets = useSafeAreaInsets();
  const { addRide, user } = useApp();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<OfferFormData>(DEFAULT_FORM);
  const [submitted, setSubmitted] = useState(false);

  const update = (key: keyof OfferFormData, val: any) => {
    setForm(prev => ({ ...prev, [key]: val }));
  };

  const canGoNext = () => {
    if (step === 1) return form.from.trim() && form.to.trim();
    if (step === 2) return form.date.trim() && form.time.trim();
    if (step === 3) return form.seats > 0 && form.price >= 0;
    return true;
  };

  const handleNext = () => {
    if (!canGoNext()) return;
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    if (step < TOTAL_STEPS) {
      setStep(s => s + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync();
    }
    if (step > 1) setStep(s => s - 1);
  };

  const handleSubmit = async () => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    const newRide: Ride = {
      id: `ride_user_${Date.now()}`,
      driverId: user?.id ?? 'user_001',
      driverName: user?.name ?? 'You',
      driverRating: user?.rating ?? 4.8,
      driverAvatarColor: user?.avatarColor ?? AVATAR_COLORS[0],
      driverRidesGiven: user?.ridesGiven ?? 0,
      from: form.from,
      to: form.to,
      date: form.date,
      time: form.time,
      seats: form.seats,
      seatsAvailable: form.seats,
      price: form.price,
      isEco: form.isEco,
      notes: form.notes,
      distance: 'TBD',
      duration: 'TBD',
      waypoints: [],
      fromLat: 40.7282,
      fromLng: -73.9942,
      toLat: 40.7580,
      toLng: -73.9855,
      postedAt: new Date().toISOString(),
    };

    await addRide(newRide);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <View style={[styles.container, styles.successContainer]}>
        <View style={styles.successIcon}>
          <Ionicons name="checkmark-circle" size={64} color={Colors.success} />
        </View>
        <Text style={styles.successTitle}>Ride Posted! 🎉</Text>
        <Text style={styles.successSub}>
          Your ride from <Text style={styles.bold}>{form.from}</Text> to{' '}
          <Text style={styles.bold}>{form.to}</Text> is now live.
        </Text>
        <View style={styles.successDetails}>
          <View style={styles.successRow}>
            <Ionicons name="calendar-outline" size={18} color={Colors.body} />
            <Text style={styles.successDetail}>{form.date} at {form.time}</Text>
          </View>
          <View style={styles.successRow}>
            <Ionicons name="people-outline" size={18} color={Colors.body} />
            <Text style={styles.successDetail}>{form.seats} seats · ${form.price}/seat</Text>
          </View>
          {form.isEco && (
            <View style={styles.successRow}>
              <Ionicons name="leaf-outline" size={18} color={Colors.success} />
              <Text style={[styles.successDetail, { color: Colors.success }]}>Eco-friendly ride</Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          style={styles.doneBtn}
          onPress={() => {
            setSubmitted(false);
            setForm(DEFAULT_FORM);
            setStep(1);
            try { router.push('/(tabs)/rides'); } catch { /* nav guard */ }
          }}
        >
          <Text style={styles.doneBtnText}>View All Rides</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.myRidesBtn}
          onPress={() => {
            setSubmitted(false);
            setForm(DEFAULT_FORM);
            setStep(1);
            try { router.push('/my-rides'); } catch { /* nav guard */ }
          }}
        >
          <Text style={styles.myRidesBtnText}>Go to My Rides</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const STEP_TITLES = [
    'Route Details',
    'Date & Time',
    'Passenger Info',
    'Review & Post',
  ];

  const STEP_SUBTITLES = [
    'Where are you starting and heading?',
    'When is the departure?',
    'How many can you take?',
    'Confirm your ride details',
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerRow}>
          {step > 1 ? (
            <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
              <Ionicons name="arrow-back" size={20} color={Colors.heading} />
            </TouchableOpacity>
          ) : (
            <View style={styles.backBtn} />
          )}
          <View style={styles.headerCenter}>
            <Text style={styles.stepLabel}>Step {step} of {TOTAL_STEPS}</Text>
            <Text style={styles.headerTitle}>{STEP_TITLES[step - 1]}</Text>
          </View>
          <View style={styles.backBtn} />
        </View>
        <StepIndicator current={step} total={TOTAL_STEPS} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.stepSubtitle}>{STEP_SUBTITLES[step - 1]}</Text>

        {/* Step 1: Route */}
        {step === 1 && (
          <View>
            <FormField
              label="Starting Point"
              value={form.from}
              onChangeText={(v: string) => update('from', v)}
              placeholder="e.g. Brooklyn Heights"
              icon="navigate-circle-outline"
            />
            <FormField
              label="Destination"
              value={form.to}
              onChangeText={(v: string) => update('to', v)}
              placeholder="e.g. Midtown Manhattan"
              icon="location-outline"
            />
            <FormField
              label="Notes (optional)"
              value={form.notes}
              onChangeText={(v: string) => update('notes', v)}
              placeholder="Any extra info for passengers..."
              multiline
            />
          </View>
        )}

        {/* Step 2: Date & Time */}
        {step === 2 && (
          <View>
            <FormField
              label="Date"
              value={form.date}
              onChangeText={(v: string) => update('date', v)}
              placeholder="e.g. 2026-03-10"
              icon="calendar-outline"
            />
            <FormField
              label="Departure Time"
              value={form.time}
              onChangeText={(v: string) => update('time', v)}
              placeholder="e.g. 08:30 AM"
              icon="time-outline"
            />

            {/* Quick date options */}
            <Text style={styles.quickLabel}>Quick Select</Text>
            <View style={styles.quickDates}>
              {['Today', 'Tomorrow', 'Day After'].map((d, i) => {
                const dt = new Date();
                dt.setDate(dt.getDate() + i);
                const dateStr = dt.toISOString().split('T')[0];
                return (
                  <TouchableOpacity
                    key={d}
                    style={[styles.quickDate, form.date === dateStr && styles.quickDateActive]}
                    onPress={() => update('date', dateStr)}
                  >
                    <Text style={[styles.quickDateLabel, form.date === dateStr && styles.quickDateLabelActive]}>{d}</Text>
                    <Text style={[styles.quickDateSub, form.date === dateStr && styles.quickDateSubActive]}>
                      {dt.toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Quick time options */}
            <Text style={styles.quickLabel}>Common Times</Text>
            <View style={styles.quickTimes}>
              {['07:00 AM', '08:00 AM', '08:30 AM', '09:00 AM', '12:00 PM', '05:00 PM', '06:00 PM'].map(t => (
                <TouchableOpacity
                  key={t}
                  style={[styles.timeChip, form.time === t && styles.timeChipActive]}
                  onPress={() => update('time', t)}
                >
                  <Text style={[styles.timeChipText, form.time === t && styles.timeChipTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Step 3: Capacity */}
        {step === 3 && (
          <View>
            <Text style={styles.fieldLabel}>Available Seats</Text>
            <View style={styles.counterRow}>
              <TouchableOpacity
                style={[styles.counterBtn, form.seats <= 1 && styles.counterBtnDisabled]}
                onPress={() => update('seats', Math.max(1, form.seats - 1))}
                disabled={form.seats <= 1}
              >
                <Ionicons name="remove" size={20} color={form.seats <= 1 ? Colors.border : Colors.heading} />
              </TouchableOpacity>
              <View style={styles.counterValue}>
                <Text style={styles.counterNum}>{form.seats}</Text>
                <Text style={styles.counterSub}>seats</Text>
              </View>
              <TouchableOpacity
                style={[styles.counterBtn, form.seats >= 6 && styles.counterBtnDisabled]}
                onPress={() => update('seats', Math.min(6, form.seats + 1))}
                disabled={form.seats >= 6}
              >
                <Ionicons name="add" size={20} color={form.seats >= 6 ? Colors.border : Colors.heading} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.fieldLabel, { marginTop: Spacing.xl }]}>Price per Seat ($)</Text>
            <View style={styles.counterRow}>
              <TouchableOpacity
                style={[styles.counterBtn, form.price <= 0 && styles.counterBtnDisabled]}
                onPress={() => update('price', Math.max(0, form.price - 1))}
                disabled={form.price <= 0}
              >
                <Ionicons name="remove" size={20} color={form.price <= 0 ? Colors.border : Colors.heading} />
              </TouchableOpacity>
              <View style={styles.counterValue}>
                <Text style={styles.counterNum}>${form.price}</Text>
                <Text style={styles.counterSub}>per seat</Text>
              </View>
              <TouchableOpacity
                style={styles.counterBtn}
                onPress={() => update('price', form.price + 1)}
              >
                <Ionicons name="add" size={20} color={Colors.heading} />
              </TouchableOpacity>
            </View>

            {/* Price presets */}
            <View style={styles.pricePresets}>
              {[5, 8, 10, 12, 15, 20].map(p => (
                <TouchableOpacity
                  key={p}
                  style={[styles.pricePreset, form.price === p && styles.pricePresetActive]}
                  onPress={() => update('price', p)}
                >
                  <Text style={[styles.pricePresetText, form.price === p && styles.pricePresetTextActive]}>
                    ${p}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Eco toggle */}
            <TouchableOpacity
              style={styles.ecoRow}
              onPress={() => update('isEco', !form.isEco)}
            >
              <View style={styles.ecoLeft}>
                <View style={[styles.ecoIcon, form.isEco && styles.ecoIconActive]}>
                  <Ionicons name="leaf" size={18} color={form.isEco ? Colors.white : Colors.success} />
                </View>
                <View>
                  <Text style={styles.ecoTitle}>Eco-Friendly Vehicle</Text>
                  <Text style={styles.ecoSub}>Electric or hybrid — mark your impact</Text>
                </View>
              </View>
              <View style={[styles.toggle, form.isEco && styles.toggleActive]}>
                <View style={[styles.toggleThumb, form.isEco && styles.toggleThumbRight]} />
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* Step 4: Review */}
        {step === 4 && (
          <View>
            <View style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <View style={[styles.reviewAvatar, { backgroundColor: user?.avatarColor ?? Colors.primary }]}>
                  <Text style={styles.reviewAvatarText}>{user?.name?.charAt(0) ?? 'Y'}</Text>
                </View>
                <View>
                  <Text style={styles.reviewDriverName}>{user?.name ?? 'You'}</Text>
                  <View style={styles.ratingRow}>
                    <Ionicons name="star" size={12} color="#F59E0B" />
                    <Text style={styles.reviewRating}>{user?.rating ?? 4.8}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.reviewDivider} />

              <View style={styles.reviewRoute}>
                <View style={styles.reviewDotFrom} />
                <View style={styles.reviewLine} />
                <View style={styles.reviewDotTo} />
                <View style={styles.reviewRouteText}>
                  <Text style={styles.reviewFrom}>{form.from}</Text>
                  <Text style={styles.reviewTime}>{form.date} · {form.time}</Text>
                  <Text style={styles.reviewTo}>{form.to}</Text>
                </View>
              </View>

              <View style={styles.reviewDivider} />

              <View style={styles.reviewMeta}>
                <View style={styles.reviewMetaItem}>
                  <Ionicons name="people-outline" size={16} color={Colors.body} />
                  <Text style={styles.reviewMetaText}>{form.seats} seats</Text>
                </View>
                <View style={styles.reviewMetaItem}>
                  <Ionicons name="cash-outline" size={16} color={Colors.body} />
                  <Text style={styles.reviewMetaText}>${form.price}/seat</Text>
                </View>
                {form.isEco && (
                  <View style={styles.reviewMetaItem}>
                    <Ionicons name="leaf-outline" size={16} color={Colors.success} />
                    <Text style={[styles.reviewMetaText, { color: Colors.success }]}>Eco</Text>
                  </View>
                )}
              </View>

              {form.notes ? (
                <>
                  <View style={styles.reviewDivider} />
                  <Text style={styles.reviewNotes}>&quot;{form.notes}&quot;</Text>
                </>
              ) : null}
            </View>

            <View style={styles.reviewNote}>
              <Ionicons name="information-circle-outline" size={16} color={Colors.body} />
              <Text style={styles.reviewNoteText}>
                Your ride will be visible to all Ridepal members in the discovery feed.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity
          style={[styles.nextBtn, !canGoNext() && styles.nextBtnDisabled]}
          onPress={handleNext}
          disabled={!canGoNext()}
          activeOpacity={0.85}
        >
          <Text style={styles.nextBtnText}>
            {step === TOTAL_STEPS ? 'Post My Ride' : 'Continue'}
          </Text>
          <Ionicons
            name={step === TOTAL_STEPS ? 'checkmark-circle-outline' : 'arrow-forward'}
            size={20}
            color={Colors.white}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  successContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  header: {
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    ...Shadows.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.sm,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  stepLabel: {
    fontSize: FontSize.xs,
    color: Colors.body,
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.heading,
  },
  scrollContent: {
    padding: Spacing.xl,
    paddingBottom: 100,
  },
  stepSubtitle: {
    fontSize: FontSize.md,
    color: Colors.body,
    marginBottom: Spacing.xl,
    lineHeight: 22,
  },
  quickLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.body,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
  },
  quickDates: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  quickDate: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  quickDateActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  quickDateLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.heading,
  },
  quickDateLabelActive: {
    color: Colors.primary,
  },
  quickDateSub: {
    fontSize: FontSize.xs,
    color: Colors.body,
    marginTop: 2,
  },
  quickDateSubActive: {
    color: Colors.primary,
  },
  quickTimes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  timeChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  timeChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  timeChipText: {
    fontSize: FontSize.sm,
    color: Colors.body,
    fontWeight: '500',
  },
  timeChipTextActive: {
    color: Colors.white,
  },
  fieldLabel: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.heading,
    marginBottom: Spacing.md,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.sm,
  },
  counterBtn: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.card,
  },
  counterBtnDisabled: {
    opacity: 0.4,
  },
  counterValue: {
    flex: 1,
    alignItems: 'center',
  },
  counterNum: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: Colors.heading,
  },
  counterSub: {
    fontSize: FontSize.xs,
    color: Colors.body,
  },
  pricePresets: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
    flexWrap: 'wrap',
  },
  pricePreset: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pricePresetActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  pricePresetText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.body,
  },
  pricePresetTextActive: {
    color: Colors.white,
  },
  ecoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginTop: Spacing.xl,
  },
  ecoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  ecoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.successLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ecoIconActive: {
    backgroundColor: Colors.success,
  },
  ecoTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.heading,
  },
  ecoSub: {
    fontSize: FontSize.xs,
    color: Colors.body,
    marginTop: 2,
  },
  toggle: {
    width: 44,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.border,
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  toggleActive: {
    backgroundColor: Colors.success,
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  toggleThumbRight: {
    alignSelf: 'flex-end',
  },
  reviewCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    ...Shadows.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  reviewAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reviewAvatarText: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.white,
  },
  reviewDriverName: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.heading,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  reviewRating: {
    fontSize: FontSize.sm,
    color: Colors.heading,
    fontWeight: '600',
  },
  reviewDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginVertical: Spacing.md,
  },
  reviewRoute: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  reviewDotFrom: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
    marginTop: 3,
  },
  reviewLine: {
    width: 2,
    backgroundColor: Colors.border,
    marginVertical: 4,
    marginHorizontal: 4,
    flex: 1,
  },
  reviewDotTo: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.success,
    marginBottom: 3,
  },
  reviewRouteText: {
    flex: 1,
    marginLeft: Spacing.md,
    justifyContent: 'space-between',
  },
  reviewFrom: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.heading,
  },
  reviewTime: {
    fontSize: FontSize.sm,
    color: Colors.body,
    marginVertical: 6,
  },
  reviewTo: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.heading,
  },
  reviewMeta: {
    flexDirection: 'row',
    gap: Spacing.lg,
  },
  reviewMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  reviewMetaText: {
    fontSize: FontSize.sm,
    color: Colors.body,
    fontWeight: '500',
  },
  reviewNotes: {
    fontSize: FontSize.md,
    color: Colors.body,
    fontStyle: 'italic',
    lineHeight: 22,
  },
  reviewNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginTop: Spacing.lg,
  },
  reviewNoteText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.primary,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: 16,
    gap: Spacing.sm,
    ...Shadows.button,
  },
  nextBtnDisabled: {
    backgroundColor: Colors.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  nextBtnText: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.white,
  },
  // Success screen
  successIcon: {
    marginBottom: Spacing.xl,
  },
  successTitle: {
    fontSize: FontSize.xxxl,
    fontWeight: '800',
    color: Colors.heading,
    marginBottom: Spacing.md,
  },
  successSub: {
    fontSize: FontSize.md,
    color: Colors.body,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: Spacing.xl,
  },
  bold: {
    fontWeight: '700',
    color: Colors.heading,
  },
  successDetails: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    width: '100%',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  successRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  successDetail: {
    fontSize: FontSize.md,
    color: Colors.body,
    fontWeight: '500',
  },
  doneBtn: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    marginBottom: Spacing.md,
    ...Shadows.button,
  },
  doneBtnText: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.white,
  },
  myRidesBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.card,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  myRidesBtnText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.body,
  },
});
