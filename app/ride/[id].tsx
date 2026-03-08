import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import MapView from '@/components/MapView';
import { Colors, BorderRadius, FontSize, Spacing, Shadows } from '@/constants/theme';
import { Ride } from '@/constants/types';
import { useApp } from '@/contexts/AppContext';

export default function RideDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { allRides, joinRide, checkJoined, refreshRides } = useApp();
  const [ride, setRide] = useState<Ride | null>(null);
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    const found = allRides.find(r => r.id === id);
    setRide(found ?? null);
    if (found) {
      setJoined(checkJoined(found.id));
    }
  }, [id, allRides, checkJoined]);

  const handleJoin = async () => {
    if (!ride || joined || ride.seatsAvailable === 0) return;

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }

    setJoining(true);
    await joinRide(ride.id);
    await refreshRides();
    setJoined(true);
    setJoining(false);
    setShowSuccess(true);

    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  if (!ride) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>Ride not found</Text>
        <TouchableOpacity onPress={() => { try { router.back(); } catch { /* nav guard */ } }} style={styles.backFallback}>
          <Text style={styles.backFallbackText}>← Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const takenSeats = ride.seats - ride.seatsAvailable;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Map */}
      <View style={styles.mapSection}>
        <MapView
          centerLat={(ride.fromLat + ride.toLat) / 2}
          centerLng={(ride.fromLng + ride.toLng) / 2}
          fromLat={ride.fromLat}
          fromLng={ride.fromLng}
          toLat={ride.toLat}
          toLng={ride.toLng}
          showRoute
          height={280}
          zoom={12}
          interactive
        />
        {/* Back button over map */}
        <TouchableOpacity
          style={[styles.backBtn, { top: insets.top + 12 }]}
          onPress={() => { try { router.back(); } catch { /* nav guard */ } }}
        >
          <Ionicons name="arrow-back" size={20} color={Colors.heading} />
        </TouchableOpacity>

        {/* Share button */}
        <TouchableOpacity
          style={[styles.shareBtn, { top: insets.top + 12 }]}
        >
          <Ionicons name="share-outline" size={20} color={Colors.heading} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Route Header */}
        <View style={styles.routeHeader}>
          <View style={styles.routeRow}>
            <View style={styles.routeLeft}>
              <View style={styles.routeDotFrom} />
              <View style={styles.routeLine} />
              <View style={styles.routeDotTo} />
            </View>
            <View style={styles.routeRight}>
              <Text style={styles.routeFrom}>{ride.from}</Text>
              <Text style={styles.routeArrow}>{ride.time} · {ride.date}</Text>
              <Text style={styles.routeTo}>{ride.to}</Text>
            </View>
          </View>

          <View style={styles.routeMeta}>
            <View style={styles.metaItem}>
              <Ionicons name="navigate-outline" size={14} color={Colors.body} />
              <Text style={styles.metaText}>{ride.distance}</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={14} color={Colors.body} />
              <Text style={styles.metaText}>{ride.duration}</Text>
            </View>
            {ride.isEco && (
              <>
                <View style={styles.metaDivider} />
                <View style={[styles.metaItem, styles.ecoItem]}>
                  <Ionicons name="leaf-outline" size={14} color={Colors.success} />
                  <Text style={[styles.metaText, { color: Colors.success }]}>Eco Ride</Text>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Driver Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Your Driver</Text>
          <View style={styles.driverRow}>
            <View style={[styles.driverAvatar, { backgroundColor: ride.driverAvatarColor }]}>
              <Text style={styles.driverAvatarText}>{ride.driverName.charAt(0)}</Text>
            </View>
            <View style={styles.driverInfo}>
              <Text style={styles.driverName}>{ride.driverName}</Text>
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={13} color="#F59E0B" />
                <Text style={styles.ratingText}>{ride.driverRating.toFixed(1)}</Text>
                <Text style={styles.ridesText}>· {ride.driverRidesGiven} rides given</Text>
              </View>
            </View>
            <View style={styles.verifiedBadge}>
              <Ionicons name="shield-checkmark" size={14} color={Colors.success} />
              <Text style={styles.verifiedText}>Verified</Text>
            </View>
          </View>
          {ride.notes ? (
            <View style={styles.notesBox}>
              <Ionicons name="chatbubble-outline" size={14} color={Colors.body} />
              <Text style={styles.notesText}>{ride.notes}</Text>
            </View>
          ) : null}
        </View>

        {/* Seats Card */}
        <View style={styles.card}>
          <View style={styles.seatsHeader}>
            <Text style={styles.cardTitle}>Passengers</Text>
            <Text style={styles.seatsCount}>
              <Text style={styles.seatsAvail}>{ride.seatsAvailable}</Text> of {ride.seats} seats left
            </Text>
          </View>
          <View style={styles.seatsRow}>
            {Array.from({ length: ride.seats }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.seatIcon,
                  i < takenSeats ? styles.seatTaken : styles.seatAvailable,
                ]}
              >
                <Ionicons
                  name="person"
                  size={20}
                  color={i < takenSeats ? Colors.white : Colors.border}
                />
              </View>
            ))}
          </View>
        </View>

        {/* Price Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Pricing</Text>
          <View style={styles.priceRow}>
            <View style={styles.priceItem}>
              <Text style={styles.priceValue}>${ride.price}</Text>
              <Text style={styles.priceLabel}>per seat</Text>
            </View>
            <View style={styles.priceDivider} />
            <View style={styles.priceItem}>
              <Text style={styles.priceValue}>{ride.distance}</Text>
              <Text style={styles.priceLabel}>distance</Text>
            </View>
            <View style={styles.priceDivider} />
            <View style={styles.priceItem}>
              <Text style={styles.priceValue}>{ride.duration}</Text>
              <Text style={styles.priceLabel}>est. time</Text>
            </View>
          </View>
        </View>

        {/* Waypoints */}
        {ride.waypoints.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Route Stops</Text>
            {ride.waypoints.map((wp, i) => (
              <View key={i} style={styles.waypointRow}>
                <View style={styles.waypointDot} />
                <Text style={styles.waypointText}>{wp}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Join Button */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {showSuccess ? (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={22} color={Colors.success} />
            <Text style={styles.successText}>You&apos;ve joined this ride! 🎉</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[
              styles.joinBtn,
              (joined || ride.seatsAvailable === 0) && styles.joinBtnDisabled,
              joining && styles.joinBtnLoading,
            ]}
            onPress={handleJoin}
            disabled={joined || ride.seatsAvailable === 0 || joining}
            activeOpacity={0.85}
          >
            <Ionicons
              name={joined ? 'checkmark-circle' : 'car-sport-outline'}
              size={22}
              color={Colors.white}
            />
            <Text style={styles.joinBtnText}>
              {joining
                ? 'Joining...'
                : joined
                ? 'Already Joined'
                : ride.seatsAvailable === 0
                ? 'No Seats Available'
                : `Join Ride · $${ride.price}`}
            </Text>
          </TouchableOpacity>
        )}
        {!joined && !showSuccess && ride.seatsAvailable > 0 && (
          <Text style={styles.footerNote}>
            {ride.seatsAvailable} seat{ride.seatsAvailable !== 1 ? 's' : ''} remaining
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  notFound: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  notFoundText: {
    fontSize: FontSize.lg,
    color: Colors.body,
  },
  backFallback: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.lg,
  },
  backFallbackText: {
    color: Colors.primary,
    fontWeight: '600',
  },
  mapSection: {
    position: 'relative',
  },
  backBtn: {
    position: 'absolute',
    left: Spacing.xl,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.card,
  },
  shareBtn: {
    position: 'absolute',
    right: Spacing.xl,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.card,
  },
  content: {
    flex: 1,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    backgroundColor: Colors.background,
    marginTop: -Spacing.xl,
  },
  routeHeader: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    margin: Spacing.xl,
    marginBottom: Spacing.md,
    padding: Spacing.xl,
    ...Shadows.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: Spacing.md,
  },
  routeLeft: {
    width: 16,
    alignItems: 'center',
    marginRight: Spacing.md,
    paddingVertical: 4,
  },
  routeDotFrom: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
  },
  routeLine: {
    width: 2,
    flex: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
  },
  routeDotTo: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.success,
  },
  routeRight: {
    flex: 1,
    justifyContent: 'space-between',
  },
  routeFrom: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.heading,
  },
  routeArrow: {
    fontSize: FontSize.sm,
    color: Colors.body,
    marginVertical: 8,
  },
  routeTo: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.heading,
  },
  routeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ecoItem: {},
  metaText: {
    fontSize: FontSize.sm,
    color: Colors.body,
    fontWeight: '500',
  },
  metaDivider: {
    width: 1,
    height: 14,
    backgroundColor: Colors.border,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
    padding: Spacing.lg,
    ...Shadows.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.heading,
    marginBottom: Spacing.md,
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  driverAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverAvatarText: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.white,
  },
  driverInfo: {
    flex: 1,
  },
  driverName: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.heading,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 3,
  },
  ratingText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.heading,
  },
  ridesText: {
    fontSize: FontSize.sm,
    color: Colors.body,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.successLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  verifiedText: {
    fontSize: FontSize.xs,
    color: Colors.success,
    fontWeight: '600',
  },
  notesBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginTop: Spacing.md,
  },
  notesText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.body,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  seatsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  seatsCount: {
    fontSize: FontSize.sm,
    color: Colors.body,
  },
  seatsAvail: {
    fontWeight: '700',
    color: Colors.primary,
  },
  seatsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  seatIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  seatTaken: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  seatAvailable: {
    backgroundColor: Colors.card,
    borderColor: Colors.border,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceItem: {
    flex: 1,
    alignItems: 'center',
  },
  priceValue: {
    fontSize: FontSize.xl,
    fontWeight: '800',
    color: Colors.heading,
  },
  priceLabel: {
    fontSize: FontSize.xs,
    color: Colors.body,
    marginTop: 2,
  },
  priceDivider: {
    width: 1,
    height: 40,
    backgroundColor: Colors.divider,
  },
  waypointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: 6,
  },
  waypointDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.body,
    opacity: 0.5,
  },
  waypointText: {
    fontSize: FontSize.md,
    color: Colors.body,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.sm,
  },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: 16,
    ...Shadows.button,
  },
  joinBtnDisabled: {
    backgroundColor: Colors.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  joinBtnLoading: {
    opacity: 0.8,
  },
  joinBtnText: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.white,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.successLight,
    borderRadius: BorderRadius.lg,
    paddingVertical: 16,
  },
  successText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.success,
  },
  footerNote: {
    fontSize: FontSize.sm,
    color: Colors.body,
    textAlign: 'center',
  },
});
