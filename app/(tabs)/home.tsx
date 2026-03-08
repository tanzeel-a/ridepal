import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  RefreshControl,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import MapView from '@/components/MapView';
import RideCard from '@/components/RideCard';
import { Colors, Shadows, BorderRadius, FontSize, Spacing } from '@/constants/theme';
import {} from '@/constants/mockData';
import { useApp } from '@/contexts/AppContext';

const NYC_LAT = 40.7282;
const NYC_LNG = -73.9942;

// Stable riders with fixed offsets (NEARBY_RIDERS used as reference)
const STABLE_RIDERS = [
  { name: 'Sarah C.', initial: 'S', color: '#7C3AED', lat: NYC_LAT + 0.008, lng: NYC_LNG - 0.005, going: '→ Midtown' },
  { name: 'Marcus W.', initial: 'M', color: '#059669', lat: NYC_LAT - 0.006, lng: NYC_LNG + 0.009, going: '→ Downtown' },
  { name: 'Priya P.', initial: 'P', color: '#DB2777', lat: NYC_LAT + 0.003, lng: NYC_LNG + 0.012, going: '→ FiDi' },
  { name: 'James O.', initial: 'J', color: '#0284C7', lat: NYC_LAT - 0.010, lng: NYC_LNG - 0.007, going: '→ Midtown' },
  { name: 'Elena R.', initial: 'E', color: '#D97706', lat: NYC_LAT + 0.011, lng: NYC_LNG + 0.003, going: '→ Upper East' },
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, allRides } = useApp();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showMap, setShowMap] = useState(true);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const handleSearch = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    router.push('/(tabs)/rides');
  };

  const recentRides = allRides.slice(0, 3);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        stickyHeaderIndices={[0]}
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <View style={styles.headerInner}>
            <View>
              <Text style={styles.greeting}>{greeting},</Text>
              <Text style={styles.userName}>{firstName} 👋</Text>
            </View>
            <TouchableOpacity
              style={styles.notifBtn}
              onPress={() => router.push('/my-rides')}
            >
              <Ionicons name="car-outline" size={22} color={Colors.heading} />
              <View style={styles.notifBadge} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Hero Search */}
        <View style={styles.heroSection}>
          <Text style={styles.heroTitle}>Where are you{'\n'}headed today?</Text>
          <View style={styles.searchCard}>
            {/* From */}
            <View style={styles.searchRow}>
              <View style={styles.searchDotFrom} />
              <TextInput
                style={styles.searchInput}
                placeholder="Starting point"
                placeholderTextColor={Colors.placeholder}
                value={from}
                onChangeText={setFrom}
                returnKeyType="next"
              />
              {from.length > 0 && (
                <TouchableOpacity onPress={() => setFrom('')}>
                  <Ionicons name="close-circle" size={18} color={Colors.placeholder} />
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.searchDivider} />
            {/* To */}
            <View style={styles.searchRow}>
              <View style={styles.searchDotTo} />
              <TextInput
                style={styles.searchInput}
                placeholder="Destination"
                placeholderTextColor={Colors.placeholder}
                value={to}
                onChangeText={setTo}
                returnKeyType="search"
                onSubmitEditing={handleSearch}
              />
              {to.length > 0 && (
                <TouchableOpacity onPress={() => setTo('')}>
                  <Ionicons name="close-circle" size={18} color={Colors.placeholder} />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity style={styles.searchBtn} onPress={handleSearch} activeOpacity={0.85}>
              <Ionicons name="search" size={20} color={Colors.white} />
              <Text style={styles.searchBtnText}>Find Rides</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => router.push('/(tabs)/rides')}
            activeOpacity={0.8}
          >
            <View style={[styles.quickIcon, { backgroundColor: Colors.primaryLight }]}>
              <Ionicons name="search-outline" size={22} color={Colors.primary} />
            </View>
            <Text style={styles.quickLabel}>Find Ride</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => router.push('/(tabs)/offer')}
            activeOpacity={0.8}
          >
            <View style={[styles.quickIcon, { backgroundColor: Colors.successLight }]}>
              <Ionicons name="add-circle-outline" size={22} color={Colors.success} />
            </View>
            <Text style={styles.quickLabel}>Offer Ride</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => router.push('/my-rides')}
            activeOpacity={0.8}
          >
            <View style={[styles.quickIcon, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="calendar-outline" size={22} color="#D97706" />
            </View>
            <Text style={styles.quickLabel}>My Rides</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => router.push('/(tabs)/planner')}
            activeOpacity={0.8}
          >
            <View style={[styles.quickIcon, { backgroundColor: '#FEE2E2' }]}>
              <Ionicons name="sparkles-outline" size={22} color="#EF4444" />
            </View>
            <Text style={styles.quickLabel}>AI Plan</Text>
          </TouchableOpacity>
        </View>

        {/* Nearby Map */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Nearby Riders</Text>
              <Text style={styles.sectionSub}>{STABLE_RIDERS.length} riders in your area</Text>
            </View>
            <TouchableOpacity
              style={styles.toggleBtn}
              onPress={() => setShowMap(v => !v)}
            >
              <Ionicons name={showMap ? 'list-outline' : 'map-outline'} size={16} color={Colors.primary} />
              <Text style={styles.toggleText}>{showMap ? 'List' : 'Map'}</Text>
            </TouchableOpacity>
          </View>

          {showMap ? (
            <View style={styles.mapWrapper}>
              <MapView
                centerLat={NYC_LAT}
                centerLng={NYC_LNG}
                riders={STABLE_RIDERS}
                height={220}
                zoom={13}
                interactive={false}
              />
              {/* Rider chips overlay at bottom */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.riderScroll}
                contentContainerStyle={styles.riderScrollContent}
              >
                {STABLE_RIDERS.map(r => (
                  <View key={r.name} style={styles.riderChip}>
                    <View style={[styles.riderChipAvatar, { backgroundColor: r.color }]}>
                      <Text style={styles.riderChipInitial}>{r.initial}</Text>
                    </View>
                    <View>
                      <Text style={styles.riderChipName}>{r.name}</Text>
                      <Text style={styles.riderChipGoing}>{r.going}</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          ) : (
            <View style={styles.riderList}>
              {STABLE_RIDERS.map(r => (
                <View key={r.name} style={styles.riderListItem}>
                  <View style={[styles.riderListAvatar, { backgroundColor: r.color }]}>
                    <Text style={styles.riderListInitial}>{r.initial}</Text>
                  </View>
                  <View style={styles.riderListInfo}>
                    <Text style={styles.riderListName}>{r.name}</Text>
                    <Text style={styles.riderListGoing}>{r.going}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.connectBtn}
                    onPress={() => router.push('/(tabs)/rides')}
                  >
                    <Text style={styles.connectText}>View</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Recent Rides */}
        <View style={[styles.section, { marginBottom: 24 }]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Available Rides</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/rides')}>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>
          {recentRides.map(ride => (
            <RideCard
              key={ride.id}
              ride={ride}
              onPress={() => router.push(`/ride/${ride.id}`)}
            />
          ))}
        </View>
      </ScrollView>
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
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: {
    fontSize: FontSize.sm,
    color: Colors.body,
    fontWeight: '500',
  },
  userName: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.heading,
  },
  notifBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  notifBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
    borderWidth: 1.5,
    borderColor: Colors.white,
  },
  heroSection: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
  },
  heroTitle: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: Colors.heading,
    lineHeight: 34,
    marginBottom: Spacing.lg,
  },
  searchCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    ...Shadows.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: 4,
  },
  searchDotFrom: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  searchDotTo: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.success,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.heading,
    paddingVertical: 6,
  },
  searchDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginVertical: Spacing.xs,
    marginLeft: 22,
  },
  searchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: 12,
    marginTop: Spacing.md,
    ...Shadows.button,
  },
  searchBtnText: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.white,
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  quickBtn: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  quickIcon: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickLabel: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.body,
    textAlign: 'center',
  },
  section: {
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.heading,
  },
  sectionSub: {
    fontSize: FontSize.xs,
    color: Colors.body,
    marginTop: 2,
  },
  seeAll: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: '600',
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  toggleText: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: '600',
  },
  mapWrapper: {
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    ...Shadows.card,
    marginBottom: Spacing.lg,
  },
  riderScroll: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  riderScrollContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    paddingTop: Spacing.sm,
    gap: Spacing.sm,
  },
  riderChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    ...Shadows.card,
  },
  riderChipAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  riderChipInitial: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.white,
  },
  riderChipName: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.heading,
  },
  riderChipGoing: {
    fontSize: 10,
    color: Colors.body,
  },
  riderList: {
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  riderListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    ...Shadows.card,
  },
  riderListAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  riderListInitial: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.white,
  },
  riderListInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  riderListName: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.heading,
  },
  riderListGoing: {
    fontSize: FontSize.sm,
    color: Colors.body,
    marginTop: 2,
  },
  connectBtn: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  connectText: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: '600',
  },
});
