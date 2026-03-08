import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadows, BorderRadius, FontSize, Spacing } from '@/constants/theme';
import { Ride } from '@/constants/types';

interface RideCardProps {
  ride: Ride;
  onPress: () => void;
  compact?: boolean;
}

export default function RideCard({ ride, onPress, compact = false }: RideCardProps) {
  const timeCategory = (() => {
    const hour = parseInt(ride.time.split(':')[0]);
    const isPM = ride.time.includes('PM');
    const h24 = isPM && hour !== 12 ? hour + 12 : (!isPM && hour === 12 ? 0 : hour);
    if (h24 < 12) return 'Morning';
    if (h24 < 17) return 'Afternoon';
    return 'Evening';
  })();

  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.card, compact && styles.cardCompact]}
      activeOpacity={0.85}
    >
      {/* Header Row */}
      <View style={styles.header}>
        <View style={styles.driverRow}>
          <View style={[styles.avatar, { backgroundColor: ride.driverAvatarColor }]}>
            <Text style={styles.avatarText}>{ride.driverName.charAt(0)}</Text>
          </View>
          <View style={styles.driverInfo}>
            <Text style={styles.driverName}>{ride.driverName}</Text>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={12} color="#F59E0B" />
              <Text style={styles.rating}>{ride.driverRating.toFixed(1)}</Text>
              <Text style={styles.ratingCount}>· {ride.driverRidesGiven} rides</Text>
            </View>
          </View>
        </View>
        <View style={styles.priceContainer}>
          <Text style={styles.price}>${ride.price}</Text>
          <Text style={styles.priceLabel}>per seat</Text>
        </View>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Route */}
      <View style={styles.routeSection}>
        <View style={styles.routeLeft}>
          <View style={styles.routeDotFrom} />
          <View style={styles.routeLine} />
          <View style={styles.routeDotTo} />
        </View>
        <View style={styles.routeRight}>
          <Text style={styles.routeFrom} numberOfLines={1}>{ride.from}</Text>
          <Text style={styles.routeTime}>{ride.time}</Text>
          <Text style={styles.routeTo} numberOfLines={1}>{ride.to}</Text>
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.badge}>
          <Ionicons name="time-outline" size={12} color={Colors.body} />
          <Text style={styles.badgeText}>{timeCategory}</Text>
        </View>
        <View style={styles.badge}>
          <Ionicons name="navigate-outline" size={12} color={Colors.body} />
          <Text style={styles.badgeText}>{ride.distance}</Text>
        </View>
        <View style={[styles.badge, styles.seatsBadge]}>
          <Ionicons name="people-outline" size={12} color={Colors.primary} />
          <Text style={[styles.badgeText, styles.seatsText]}>
            {ride.seatsAvailable} seat{ride.seatsAvailable !== 1 ? 's' : ''} left
          </Text>
        </View>
        {ride.isEco && (
          <View style={[styles.badge, styles.ecoBadge]}>
            <Ionicons name="leaf-outline" size={12} color={Colors.success} />
            <Text style={[styles.badgeText, styles.ecoText]}>Eco</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  cardCompact: {
    padding: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: Colors.white,
    fontSize: FontSize.md,
    fontWeight: '700',
  },
  driverInfo: {
    marginLeft: Spacing.sm,
  },
  driverName: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.heading,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  rating: {
    fontSize: FontSize.xs,
    color: Colors.heading,
    fontWeight: '600',
    marginLeft: 2,
  },
  ratingCount: {
    fontSize: FontSize.xs,
    color: Colors.body,
    marginLeft: 2,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.primary,
  },
  priceLabel: {
    fontSize: FontSize.xs,
    color: Colors.body,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginVertical: Spacing.md,
  },
  routeSection: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: Spacing.md,
  },
  routeLeft: {
    width: 16,
    alignItems: 'center',
    marginRight: Spacing.md,
    paddingVertical: 2,
  },
  routeDotFrom: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  routeLine: {
    width: 2,
    flex: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
  },
  routeDotTo: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.success,
  },
  routeRight: {
    flex: 1,
    justifyContent: 'space-between',
  },
  routeFrom: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.heading,
  },
  routeTime: {
    fontSize: FontSize.sm,
    color: Colors.body,
    marginVertical: 6,
  },
  routeTo: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.heading,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    gap: 3,
  },
  badgeText: {
    fontSize: FontSize.xs,
    color: Colors.body,
    fontWeight: '500',
  },
  seatsBadge: {
    backgroundColor: Colors.primaryLight,
  },
  seatsText: {
    color: Colors.primary,
  },
  ecoBadge: {
    backgroundColor: Colors.successLight,
  },
  ecoText: {
    color: Colors.success,
  },
});
