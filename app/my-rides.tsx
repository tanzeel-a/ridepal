import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import RideCard from '@/components/RideCard';
import { Colors, BorderRadius, FontSize, Spacing, Shadows } from '@/constants/theme';
import { Ride } from '@/constants/types';
import { useApp } from '@/contexts/AppContext';

type TabType = 'upcoming' | 'posted';

export default function MyRidesScreen() {
  const insets = useSafeAreaInsets();
  const { allRides, joinedRides, postedRides, refreshRides } = useApp();
  const [activeTab, setActiveTab] = useState<TabType>('upcoming');
  const [refreshing, setRefreshing] = useState(false);

  const joinedRideObjects: Ride[] = joinedRides
    .map(j => allRides.find(r => r.id === j.rideId))
    .filter((r): r is Ride => !!r);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshRides();
    setRefreshing(false);
  };

  const TABS: { key: TabType; label: string; count: number }[] = [
    { key: 'upcoming', label: 'Joined Rides', count: joinedRideObjects.length },
    { key: 'posted', label: 'My Offers', count: postedRides.length },
  ];

  const displayRides = activeTab === 'upcoming' ? joinedRideObjects : postedRides;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backBtn} onPress={() => { try { router.back(); } catch { /* nav guard */ } }}>
            <Ionicons name="arrow-back" size={20} color={Colors.heading} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Rides</Text>
          <View style={styles.backBtn} />
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          {TABS.map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, activeTab === tab.key && styles.tabActive]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
                {tab.label}
              </Text>
              {tab.count > 0 && (
                <View style={[styles.tabBadge, activeTab === tab.key && styles.tabBadgeActive]}>
                  <Text style={[styles.tabBadgeText, activeTab === tab.key && styles.tabBadgeTextActive]}>
                    {tab.count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {displayRides.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name={activeTab === 'upcoming' ? 'car-outline' : 'add-circle-outline'}
                size={44}
                color={Colors.placeholder}
              />
            </View>
            <Text style={styles.emptyTitle}>
              {activeTab === 'upcoming' ? 'No rides joined yet' : 'No rides offered yet'}
            </Text>
            <Text style={styles.emptySub}>
              {activeTab === 'upcoming'
                ? 'Browse available rides and join one to get started'
                : 'Share your route and help your community'}
            </Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => {
                try {
                  if (activeTab === 'upcoming') {
                    router.push('/(tabs)/rides');
                  } else {
                    router.push('/(tabs)/offer');
                  }
                } catch { /* nav guard */ }
              }}
            >
              <Ionicons
                name={activeTab === 'upcoming' ? 'search-outline' : 'add-outline'}
                size={16}
                color={Colors.white}
              />
              <Text style={styles.emptyBtnText}>
                {activeTab === 'upcoming' ? 'Browse Rides' : 'Offer a Ride'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {activeTab === 'upcoming' && (
              <View style={styles.summaryCard}>
                <View style={styles.summaryItem}>
                  <Ionicons name="checkmark-circle-outline" size={20} color={Colors.success} />
                  <Text style={styles.summaryText}>{joinedRideObjects.length} ride{joinedRideObjects.length !== 1 ? 's' : ''} joined</Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryItem}>
                  <Ionicons name="leaf-outline" size={20} color={Colors.success} />
                  <Text style={styles.summaryText}>
                    {joinedRideObjects.filter(r => r.isEco).length} eco rides
                  </Text>
                </View>
              </View>
            )}
            {activeTab === 'posted' && (
              <View style={styles.summaryCard}>
                <View style={styles.summaryItem}>
                  <Ionicons name="car-outline" size={20} color={Colors.primary} />
                  <Text style={styles.summaryText}>{postedRides.length} ride{postedRides.length !== 1 ? 's' : ''} posted</Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryItem}>
                  <Ionicons name="people-outline" size={20} color={Colors.primary} />
                  <Text style={styles.summaryText}>
                    {postedRides.reduce((sum, r) => sum + (r.seats - r.seatsAvailable), 0)} passengers
                  </Text>
                </View>
              </View>
            )}

            {displayRides.map(ride => (
              <RideCard
                key={ride.id}
                ride={ride}
                onPress={() => { try { router.push(`/ride/${ride.id}`); } catch { /* nav guard */ } }}
              />
            ))}
          </>
        )}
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
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    ...Shadows.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.heading,
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  tabActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  tabText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.body,
  },
  tabTextActive: {
    color: Colors.primary,
  },
  tabBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  tabBadgeActive: {
    backgroundColor: Colors.primary,
  },
  tabBadgeText: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.body,
  },
  tabBadgeTextActive: {
    color: Colors.white,
  },
  content: {
    padding: Spacing.xl,
    paddingBottom: 40,
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    ...Shadows.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  summaryItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    justifyContent: 'center',
  },
  summaryText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.body,
  },
  summaryDivider: {
    width: 1,
    backgroundColor: Colors.divider,
    marginHorizontal: Spacing.md,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 60,
    gap: Spacing.md,
  },
  emptyIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.heading,
  },
  emptySub: {
    fontSize: FontSize.md,
    color: Colors.body,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 280,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.md,
    ...Shadows.button,
  },
  emptyBtnText: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.white,
  },
});
