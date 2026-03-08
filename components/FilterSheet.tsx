import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadows, BorderRadius, FontSize, Spacing } from '@/constants/theme';
import { FilterOptions, TimeSlot } from '@/constants/types';

interface FilterSheetProps {
  visible: boolean;
  filters: FilterOptions;
  onClose: () => void;
  onApply: (filters: FilterOptions) => void;
}

const TIME_SLOTS: { key: TimeSlot; label: string; icon: string }[] = [
  { key: 'all', label: 'All Times', icon: 'time-outline' },
  { key: 'morning', label: 'Morning (5–12)', icon: 'sunny-outline' },
  { key: 'afternoon', label: 'Afternoon (12–5)', icon: 'partly-sunny-outline' },
  { key: 'evening', label: 'Evening (5–10)', icon: 'moon-outline' },
];

const PRICE_OPTIONS = [5, 10, 15, 20, 25, 50];

export default function FilterSheet({ visible, filters, onClose, onApply }: FilterSheetProps) {
  const [local, setLocal] = React.useState<FilterOptions>(filters);

  React.useEffect(() => {
    setLocal(filters);
  }, [filters, visible]);

  return (
    <Modal visible={visible} animationType="slide" transparent presentationStyle="overFullScreen">
      <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>Filter Rides</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={Colors.heading} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Time Slot */}
          <Text style={styles.sectionLabel}>Departure Time</Text>
          <View style={styles.optionGrid}>
            {TIME_SLOTS.map(slot => (
              <TouchableOpacity
                key={slot.key}
                style={[styles.optionChip, local.timeSlot === slot.key && styles.optionChipActive]}
                onPress={() => setLocal(prev => ({ ...prev, timeSlot: slot.key }))}
              >
                <Ionicons
                  name={slot.icon as any}
                  size={16}
                  color={local.timeSlot === slot.key ? Colors.white : Colors.body}
                />
                <Text style={[styles.optionText, local.timeSlot === slot.key && styles.optionTextActive]}>
                  {slot.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Max Price */}
          <Text style={styles.sectionLabel}>Max Price per Seat</Text>
          <View style={styles.priceRow}>
            {PRICE_OPTIONS.map(p => (
              <TouchableOpacity
                key={p}
                style={[styles.priceChip, local.maxPrice === p && styles.priceChipActive]}
                onPress={() => setLocal(prev => ({ ...prev, maxPrice: p }))}
              >
                <Text style={[styles.priceText, local.maxPrice === p && styles.priceTextActive]}>
                  ${p}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Min Seats */}
          <Text style={styles.sectionLabel}>Minimum Seats Available</Text>
          <View style={styles.seatsRow}>
            {[1, 2, 3, 4].map(s => (
              <TouchableOpacity
                key={s}
                style={[styles.seatChip, local.minSeats === s && styles.seatChipActive]}
                onPress={() => setLocal(prev => ({ ...prev, minSeats: s }))}
              >
                <Ionicons
                  name="person-outline"
                  size={14}
                  color={local.minSeats === s ? Colors.white : Colors.body}
                />
                <Text style={[styles.seatText, local.minSeats === s && styles.seatTextActive]}>
                  {s}+
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Eco Only */}
          <TouchableOpacity
            style={styles.ecoToggle}
            onPress={() => setLocal(prev => ({ ...prev, ecoOnly: !prev.ecoOnly }))}
          >
            <View style={styles.ecoLeft}>
              <View style={[styles.ecoIcon, local.ecoOnly && styles.ecoIconActive]}>
                <Ionicons name="leaf" size={16} color={local.ecoOnly ? Colors.white : Colors.success} />
              </View>
              <View>
                <Text style={styles.ecoTitle}>Eco-Friendly Only</Text>
                <Text style={styles.ecoSub}>Show only electric & hybrid vehicles</Text>
              </View>
            </View>
            <View style={[styles.toggle, local.ecoOnly && styles.toggleActive]}>
              <View style={[styles.toggleThumb, local.ecoOnly && styles.toggleThumbActive]} />
            </View>
          </TouchableOpacity>
        </ScrollView>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.resetBtn}
            onPress={() => setLocal({ timeSlot: 'all', maxPrice: 50, minSeats: 1, ecoOnly: false })}
          >
            <Text style={styles.resetText}>Reset</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.applyBtn}
            onPress={() => { onApply(local); onClose(); }}
          >
            <Text style={styles.applyText}>Apply Filters</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.xl,
    paddingBottom: 32,
    maxHeight: '80%',
    ...Shadows.elevated,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: BorderRadius.full,
    alignSelf: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.heading,
  },
  sectionLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.body,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  optionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  optionChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  optionText: {
    fontSize: FontSize.sm,
    color: Colors.body,
    fontWeight: '500',
  },
  optionTextActive: {
    color: Colors.white,
  },
  priceRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  priceChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  priceChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  priceText: {
    fontSize: FontSize.sm,
    color: Colors.body,
    fontWeight: '600',
  },
  priceTextActive: {
    color: Colors.white,
  },
  seatsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  seatChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  seatChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  seatText: {
    fontSize: FontSize.sm,
    color: Colors.body,
    fontWeight: '600',
  },
  seatTextActive: {
    color: Colors.white,
  },
  ecoToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginTop: Spacing.lg,
  },
  ecoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  ecoIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
  toggleThumbActive: {
    alignSelf: 'flex-end',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.xl,
  },
  resetBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.card,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  resetText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.body,
  },
  applyBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    ...Shadows.button,
  },
  applyText: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.white,
  },
});
