import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  RefreshControl,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import RideCard from '@/components/RideCard';
import FilterSheet from '@/components/FilterSheet';
import { Colors, BorderRadius, FontSize, Spacing, Shadows } from '@/constants/theme';
import { FilterOptions, TimeSlot } from '@/constants/types';
import { useApp } from '@/contexts/AppContext';

const TIME_CHIPS: { key: TimeSlot; label: string; icon: string }[] = [
  { key: 'all', label: 'All', icon: 'apps-outline' },
  { key: 'morning', label: 'Morning', icon: 'sunny-outline' },
  { key: 'afternoon', label: 'Afternoon', icon: 'partly-sunny-outline' },
  { key: 'evening', label: 'Evening', icon: 'moon-outline' },
];

const DEFAULT_FILTERS: FilterOptions = {
  timeSlot: 'all',
  maxPrice: 50,
  minSeats: 1,
  ecoOnly: false,
};

function getHour(timeStr: string): number {
  const [hStr, period] = timeStr.split(' ');
  const [h] = hStr.split(':').map(Number);
  if (period === 'PM' && h !== 12) return h + 12;
  if (period === 'AM' && h === 12) return 0;
  return h;
}

export default function RidesScreen() {
  const insets = useSafeAreaInsets();
  const { allRides } = useApp();
  const [filters, setFilters] = useState<FilterOptions>(DEFAULT_FILTERS);
  const [filterVisible, setFilterVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTime, setActiveTime] = useState<TimeSlot>('all');

  const handleTimeChip = (t: TimeSlot) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync();
    }
    setActiveTime(t);
    setFilters(prev => ({ ...prev, timeSlot: t }));
  };

  const filtered = useMemo(() => {
    return allRides.filter(ride => {
      const hour = getHour(ride.time);

      if (filters.timeSlot === 'morning' && !(hour >= 5 && hour < 12)) return false;
      if (filters.timeSlot === 'afternoon' && !(hour >= 12 && hour < 17)) return false;
      if (filters.timeSlot === 'evening' && !(hour >= 17 && hour < 22)) return false;
      if (ride.price > filters.maxPrice) return false;
      if (ride.seatsAvailable < filters.minSeats) return false;
      if (filters.ecoOnly && !ride.isEco) return false;
      return true;
    });
  }, [allRides, filters]);

  const activeFiltersCount = [
    filters.timeSlot !== 'all',
    filters.maxPrice !== 50,
    filters.minSeats !== 1,
    filters.ecoOnly,
  ].filter(Boolean).length;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Available Rides</Text>
            <Text style={styles.headerSub}>{filtered.length} rides found</Text>
          </View>
          <TouchableOpacity
            style={[styles.filterBtn, activeFiltersCount > 0 && styles.filterBtnActive]}
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setFilterVisible(true);
            }}
          >
            <Ionicons
              name="options-outline"
              size={18}
              color={activeFiltersCount > 0 ? Colors.white : Colors.heading}
            />
            {activeFiltersCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFiltersCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Time Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipScroll}
        >
          {TIME_CHIPS.map(chip => (
            <TouchableOpacity
              key={chip.key}
              style={[styles.chip, activeTime === chip.key && styles.chipActive]}
              onPress={() => handleTimeChip(chip.key)}
            >
              <Ionicons
                name={chip.icon as any}
                size={14}
                color={activeTime === chip.key ? Colors.white : Colors.body}
              />
              <Text style={[styles.chipText, activeTime === chip.key && styles.chipTextActive]}>
                {chip.label}
              </Text>
            </TouchableOpacity>
          ))}

          {/* Eco chip */}
          <TouchableOpacity
            style={[styles.chip, filters.ecoOnly && styles.chipEcoActive]}
            onPress={() => setFilters(prev => ({ ...prev, ecoOnly: !prev.ecoOnly }))}
          >
            <Ionicons
              name="leaf-outline"
              size={14}
              color={filters.ecoOnly ? Colors.white : Colors.success}
            />
            <Text style={[styles.chipText, filters.ecoOnly && styles.chipTextActive]}>
              Eco
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              setTimeout(() => setRefreshing(false), 800);
            }}
            tintColor={Colors.primary}
          />
        }
      >
        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="car-outline" size={40} color={Colors.placeholder} />
            </View>
            <Text style={styles.emptyTitle}>No rides found</Text>
            <Text style={styles.emptySub}>Try adjusting your filters or check back later</Text>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => {
                setFilters(DEFAULT_FILTERS);
                setActiveTime('all');
              }}
            >
              <Text style={styles.resetText}>Reset Filters</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filtered.map(ride => (
            <RideCard
              key={ride.id}
              ride={ride}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.selectionAsync();
                try { router.push(`/ride/${ride.id}`); } catch { /* nav guard */ }
              }}
            />
          ))
        )}
      </ScrollView>

      <FilterSheet
        visible={filterVisible}
        filters={filters}
        onClose={() => setFilterVisible(false)}
        onApply={(f) => {
          setFilters(f);
          setActiveTime(f.timeSlot);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    backgroundColor: Colors.white,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    ...Shadows.card,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.heading,
  },
  headerSub: {
    fontSize: FontSize.sm,
    color: Colors.body,
    marginTop: 2,
  },
  filterBtn: {
    width: 42,
    height: 42,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  filterBtnActive: {
    backgroundColor: Colors.primary,
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.error,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.white,
  },
  filterBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.white,
  },
  chipScroll: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipEcoActive: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  chipText: {
    fontSize: FontSize.sm,
    color: Colors.body,
    fontWeight: '500',
  },
  chipTextActive: {
    color: Colors.white,
  },
  list: {
    padding: Spacing.xl,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.heading,
    marginBottom: Spacing.sm,
  },
  emptySub: {
    fontSize: FontSize.md,
    color: Colors.body,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.xl,
  },
  resetBtn: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primaryLight,
  },
  resetText: {
    fontSize: FontSize.md,
    color: Colors.primary,
    fontWeight: '600',
  },
});
