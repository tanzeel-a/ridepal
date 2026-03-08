import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  Animated,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@fastshot/auth';
import { supabase, haversineDistance, isInIndia, type UserBroadcast, type Match } from '@/lib/supabase';
import { Colors, FontSize, MonoFont } from '@/constants/theme';
import CartesianBackground from '@/components/CartesianBackground';
import RadarAnimation from '@/components/RadarAnimation';
import MatchIDModal from '@/components/MatchIDModal';
import PaywallModal from '@/components/PaywallModal';
import { generateText } from '@fastshot/ai';
import { adapty } from 'react-native-adapty';

// Conditionally import WebView to prevent Error #130 on web platform
// where the module may not resolve correctly during rapid navigation.
let WebViewComponent: React.ComponentType<any> | null = null;
if (Platform.OS !== 'web') {
  try {
    WebViewComponent = require('react-native-webview').WebView;
  } catch {
    // WebView not available — will use fallback
  }
}

// Mock GPS (NYC area – in real app use expo-location)
const MOCK_LAT = 40.7282;
const MOCK_LNG = -73.9942;

function generateMatchCode() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

const AVATAR_COLORS = ['#0066FF', '#00D4AA', '#FF6B6B', '#FFB820', '#9B59B6', '#E74C3C'];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [destination, setDestination] = useState('');
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [nearbyUsers, setNearbyUsers] = useState<UserBroadcast[]>([]);
  const [match, setMatch] = useState<Match | null>(null);
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [ridesUsed, setRidesUsed] = useState(0);
  const [isPremium, setIsPremium] = useState(false);
  const [coords] = useState({ lat: MOCK_LAT, lng: MOCK_LNG });
  const [aiSuggestion, setAiSuggestion] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  const broadcastId = useRef<string | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Coordinate drift animation (simulate map panning)
  const coordAnimX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Simulate slow coordinate drift
    const drift = Animated.loop(
      Animated.sequence([
        Animated.timing(coordAnimX, { toValue: 0.0002, duration: 3000, useNativeDriver: false }),
        Animated.timing(coordAnimX, { toValue: -0.0001, duration: 2500, useNativeDriver: false }),
        Animated.timing(coordAnimX, { toValue: 0, duration: 2000, useNativeDriver: false }),
      ])
    );
    drift.start();
    return () => drift.stop();
  }, []);

  // Load ride counter and premium status
  useEffect(() => {
    if (user) {
      loadRideCounter();
      loadPremiumStatus();
    }
  }, [user]);

  const loadRideCounter = async () => {
    if (!user) return;
    try {
      const { data } = await supabase
        .from('ride_counters')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (data) {
        setRidesUsed(data.rides_used ?? 0);
        setIsPremium(data.is_premium ?? false);
      } else {
        // Create counter
        await supabase.from('ride_counters').insert({
          user_id: user.id,
          rides_used: 0,
          free_rides_limit: 10,
          is_premium: false,
        });
      }
    } catch {
      // silent
    }
  };

  const loadPremiumStatus = async () => {
    try {
      const profile = await adapty.getProfile();
      const active = profile?.accessLevels?.['premium']?.isActive ?? false;
      setIsPremium(active);
      if (active && user) {
        await supabase
          .from('ride_counters')
          .upsert({ user_id: user.id, is_premium: true }, { onConflict: 'user_id' });
      }
    } catch {
      // silent
    }
  };

  // Subscribe to realtime broadcasts
  useEffect(() => {
    const channel = supabase
      .channel('broadcasts-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'broadcasts' },
        () => { fetchNearbyUsers(); }
      )
      .subscribe();

    channelRef.current = channel;
    fetchNearbyUsers();

    return () => {
      void channel.unsubscribe();
    };
  }, []);

  // Subscribe to matches
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel('matches-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'matches',
          filter: `user2_id=eq.${user.id}`,
        },
        (payload) => {
          const newMatch = payload.new as Match;
          setMatch(newMatch);
          setShowMatchModal(true);
          if (Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
        }
      )
      .subscribe();

    return () => void channel.unsubscribe();
  }, [user]);

  const fetchNearbyUsers = useCallback(async () => {
    try {
      const { data } = await supabase
        .from('broadcasts')
        .select('*')
        .eq('is_active', true);

      if (data) {
        const nearby = data.filter((b: UserBroadcast) => {
          if (b.user_id === user?.id) return false;
          const dist = haversineDistance(coords.lat, coords.lng, b.lat, b.lng);
          return dist <= 100; // 100m
        });
        setNearbyUsers(nearby);
      }
    } catch {
      // silent
    }
  }, [coords, user]);

  const handleBroadcast = async () => {
    if (!destination.trim()) {
      Alert.alert('Destination Required', 'Enter your destination to start matching');
      return;
    }
    if (!user) {
      try {
        router.push('/(auth)/login');
      } catch {
        // Ignore navigation errors if navigator is not ready
      }
      return;
    }

    // Check ride limit
    if (ridesUsed >= 10 && !isPremium) {
      setShowPaywall(true);
      return;
    }

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }

    try {
      const displayName = user.email?.split('@')[0] ?? 'User';
      const initial = displayName[0].toUpperCase();
      const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

      // Deactivate existing broadcast
      if (broadcastId.current) {
        await supabase
          .from('broadcasts')
          .update({ is_active: false })
          .eq('id', broadcastId.current);
      }

      const { data, error } = await supabase
        .from('broadcasts')
        .insert({
          user_id: user.id,
          display_name: displayName,
          avatar_color: color,
          avatar_initial: initial,
          lat: coords.lat,
          lng: coords.lng,
          destination: destination.trim(),
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;

      broadcastId.current = data.id;
      setIsBroadcasting(true);

      // Increment ride counter
      await supabase
        .from('ride_counters')
        .upsert(
          { user_id: user.id, rides_used: ridesUsed + 1 },
          { onConflict: 'user_id' }
        );
      setRidesUsed(prev => prev + 1);

      // Find matching users and get AI suggestions
      setTimeout(() => checkForMatches(), 2000);
      fetchAISuggestion(destination.trim());

    } catch (err) {
      Alert.alert('Error', 'Could not broadcast. Please try again.');
    }
  };

  const checkForMatches = async () => {
    if (!user) return;
    try {
      const { data } = await supabase
        .from('broadcasts')
        .select('*')
        .eq('is_active', true)
        .neq('user_id', user.id);

      if (!data) return;

      for (const b of data as UserBroadcast[]) {
        const dist = haversineDistance(coords.lat, coords.lng, b.lat, b.lng);
        const sameDestination =
          b.destination.toLowerCase().includes(destination.toLowerCase()) ||
          destination.toLowerCase().includes(b.destination.toLowerCase());

        if (dist <= 100 && sameDestination) {
          // Create match
          const matchCode = generateMatchCode();
          const displayName = user.email?.split('@')[0] ?? 'User';

          const { data: matchData } = await supabase
            .from('matches')
            .insert({
              user1_id: user.id,
              user2_id: b.user_id,
              user1_name: displayName,
              user2_name: b.display_name,
              destination: destination.trim(),
              match_code: matchCode,
              lat: (coords.lat + b.lat) / 2,
              lng: (coords.lng + b.lng) / 2,
              fare_estimate: estimateFare(dist, coords.lat, coords.lng),
              split_amount: estimateFare(dist, coords.lat, coords.lng) / 2,
              currency: isInIndia(coords.lat, coords.lng) ? 'INR' : 'USD',
              status: 'pending',
            })
            .select()
            .single();

          if (matchData) {
            setMatch(matchData);
            setShowMatchModal(true);
            if (Platform.OS !== 'web') {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }
          }
          break;
        }
      }
    } catch {
      // silent
    }
  };

  const estimateFare = (distMeters: number, lat: number, lng: number): number => {
    const inIndia = isInIndia(lat, lng);
    const baseFare = inIndia ? 30 : 3.0;
    const perKm = inIndia ? 12 : 1.5;
    return baseFare + (distMeters / 1000) * perKm;
  };

  const fetchAISuggestion = async (dest: string) => {
    setLoadingAI(true);
    try {
      const prompt = `You are a ride-matching assistant. A user is at coordinates ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)} heading to "${dest}". Suggest a safe, visible meeting point (e.g., "Metro Gate 2", "Bus Stop at Main St", "Corner of 5th and Broadway"). Keep response to 1 short sentence. Include a fare estimate split between 2 people based on local rates.`;
      const result = await generateText({ prompt });
      setAiSuggestion(result ?? '');
    } catch {
      setAiSuggestion(`Meet at nearest transit stop near ${dest}`);
    } finally {
      setLoadingAI(false);
    }
  };

  const stopBroadcast = async () => {
    if (broadcastId.current) {
      await supabase
        .from('broadcasts')
        .update({ is_active: false })
        .eq('id', broadcastId.current);
      broadcastId.current = null;
    }
    setIsBroadcasting(false);
    setAiSuggestion('');
  };

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'GOOD_MORNING';
    if (h < 17) return 'GOOD_AFTERNOON';
    return 'GOOD_EVENING';
  };

  const displayName = user?.email?.split('@')[0] ?? 'guest';
  const latDisplay = coords.lat.toFixed(6);
  const lngDisplay = coords.lng.toFixed(6);

  return (
    <View style={styles.root}>
      {/* Cartesian grid background */}
      <CartesianBackground />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.userName}>{displayName.toUpperCase()}</Text>
          </View>
          <View style={styles.headerRight}>
            {/* Live coordinates */}
            <View style={styles.coordBox}>
              <Text style={styles.coordText}>LAT {latDisplay}</Text>
              <Text style={styles.coordText}>LNG {lngDisplay}</Text>
            </View>
            <TouchableOpacity
              style={styles.profileBtn}
              onPress={() => { try { router.push('/(tabs)/profile'); } catch { /* nav guard */ } }}
            >
              <Text style={styles.profileInitial}>{displayName[0]?.toUpperCase() ?? '?'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Status bar */}
        <View style={styles.statusBar}>
          <View style={[styles.statusDot, { backgroundColor: isBroadcasting ? Colors.accent : Colors.muted }]} />
          <Text style={styles.statusText}>
            {isBroadcasting ? `BROADCASTING → ${destination.toUpperCase()}` : 'STANDBY // enter destination'}
          </Text>
          <Text style={styles.ridesLabel}>
            {isPremium ? '∞ RIDES' : `${10 - Math.min(ridesUsed, 10)} FREE`}
          </Text>
        </View>

        {/* Radar / Map Area */}
        <View style={styles.radarSection}>
          <View style={styles.radarContainer}>
            {/* Silver map background */}
            <CartesianMapView
              lat={coords.lat}
              lng={coords.lng}
              nearbyUsers={nearbyUsers}
              match={match}
              broadcasting={isBroadcasting}
            />

            {/* Radar overlay */}
            {isBroadcasting && (
              <View style={styles.radarOverlay} pointerEvents="none">
                <RadarAnimation size={180} active={isBroadcasting} />
              </View>
            )}

            {/* Coordinate axis labels */}
            <Text style={styles.axisX}>X</Text>
            <Text style={styles.axisY}>Y</Text>
            <Text style={styles.coordTL}>{(coords.lat + 0.002).toFixed(4)}°N</Text>
            <Text style={styles.coordBR}>{(coords.lng + 0.003).toFixed(4)}°E</Text>
          </View>

          {/* Nearby count */}
          <View style={styles.nearbyBadge}>
            <View style={styles.nearbyDot} />
            <Text style={styles.nearbyText}>
              {nearbyUsers.length} SIGNAL{nearbyUsers.length !== 1 ? 'S' : ''} NEARBY
            </Text>
          </View>
        </View>

        {/* Destination Input */}
        <View style={styles.inputSection}>
          <Text style={styles.inputLabel}>DESTINATION_INPUT</Text>
          <View style={styles.inputRow}>
            <View style={styles.inputFromDot} />
            <View style={styles.inputField}>
              <TextInput
                style={styles.destinationInput}
                placeholder="enter destination..."
                placeholderTextColor={Colors.placeholder}
                value={destination}
                onChangeText={(t) => {
                  setDestination(t);
                  if (isBroadcasting) stopBroadcast();
                }}
                onSubmitEditing={handleBroadcast}
                returnKeyType="go"
                autoCorrect={false}
                autoCapitalize="words"
              />
            </View>
            {destination.length > 0 && (
              <TouchableOpacity onPress={() => {
                setDestination('');
                stopBroadcast();
              }}>
                <Ionicons name="close-circle" size={18} color={Colors.placeholder} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Broadcast Button */}
        {!isBroadcasting ? (
          <TouchableOpacity
            style={styles.broadcastBtn}
            onPress={handleBroadcast}
            activeOpacity={0.85}
          >
            <Ionicons name="radio-outline" size={20} color={Colors.white} />
            <Text style={styles.broadcastText}>BROADCAST_LOCATION →</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.broadcastBtn, styles.stopBtn]}
            onPress={stopBroadcast}
            activeOpacity={0.85}
          >
            <Ionicons name="stop-circle-outline" size={20} color={Colors.white} />
            <Text style={styles.broadcastText}>STOP_BROADCAST</Text>
          </TouchableOpacity>
        )}

        {/* AI Suggestion */}
        {(aiSuggestion || loadingAI) && (
          <View style={styles.aiCard}>
            <View style={styles.aiHeader}>
              <Ionicons name="sparkles" size={14} color={Colors.primary} />
              <Text style={styles.aiLabel}>AI_MEETING_POINT</Text>
              {loadingAI && (
                <View style={styles.aiLoading}>
                  <Text style={styles.aiLoadingText}>computing...</Text>
                </View>
              )}
            </View>
            {!loadingAI && aiSuggestion ? (
              <Text style={styles.aiText}>{aiSuggestion}</Text>
            ) : null}
          </View>
        )}

        {/* Nearby Signals */}
        {nearbyUsers.length > 0 && (
          <View style={styles.signalsSection}>
            <Text style={styles.sectionLabel}>NEARBY_SIGNALS [{nearbyUsers.length}]</Text>
            {nearbyUsers.map((u) => (
              <NearbyUserCard key={u.id} user={u} myLat={coords.lat} myLng={coords.lng} />
            ))}
          </View>
        )}

        {/* Quick Nav */}
        <View style={styles.quickNav}>
          <TouchableOpacity
            style={styles.quickItem}
            onPress={() => { try { router.push('/(tabs)/planner'); } catch { /* nav guard */ } }}
          >
            <View style={[styles.quickIcon, { backgroundColor: Colors.primaryLight }]}>
              <Ionicons name="sparkles-outline" size={20} color={Colors.primary} />
            </View>
            <Text style={styles.quickLabel}>AI PLANNER</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickItem}
            onPress={() => { try { router.push('/my-rides'); } catch { /* nav guard */ } }}
          >
            <View style={[styles.quickIcon, { backgroundColor: Colors.accentLight }]}>
              <Ionicons name="calendar-outline" size={20} color={Colors.accent} />
            </View>
            <Text style={styles.quickLabel}>MY RIDES</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickItem}
            onPress={() => { try { router.push('/(tabs)/rides'); } catch { /* nav guard */ } }}
          >
            <View style={[styles.quickIcon, { backgroundColor: Colors.warningLight }]}>
              <Ionicons name="car-outline" size={20} color={Colors.warning} />
            </View>
            <Text style={styles.quickLabel}>BROWSE</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickItem}
            onPress={() => setShowPaywall(true)}
          >
            <View style={[styles.quickIcon, { backgroundColor: Colors.errorLight }]}>
              <Ionicons name="flash-outline" size={20} color={Colors.error} />
            </View>
            <Text style={styles.quickLabel}>UPGRADE</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Match ID Modal */}
      {match && (
        <MatchIDModal
          visible={showMatchModal}
          matchCode={match.match_code}
          matchName={match.user1_id === user?.id ? match.user2_name : match.user1_name}
          destination={match.destination}
          meetingPoint={match.meeting_point}
          fareEstimate={match.fare_estimate}
          splitAmount={match.split_amount}
          currency={match.currency}
          onConfirm={() => {
            setShowMatchModal(false);
            Alert.alert('✓ VERIFIED', 'You are now connected! Have a safe ride.');
          }}
          onClose={() => setShowMatchModal(false)}
        />
      )}

      {/* Paywall Modal */}
      <PaywallModal
        visible={showPaywall}
        ridesUsed={ridesUsed}
        isIndia={isInIndia(coords.lat, coords.lng)}
        onSuccess={() => {
          setIsPremium(true);
          setShowPaywall(false);
        }}
        onClose={() => setShowPaywall(false)}
      />
    </View>
  );
}

// Cartesian-styled map using WebView with silver CartoDB tiles
function CartesianMapView({
  lat,
  lng,
  nearbyUsers,
  match,
  broadcasting,
}: {
  lat: number;
  lng: number;
  nearbyUsers: UserBroadcast[];
  match: Match | null;
  broadcasting: boolean;
}) {
  // Fallback for web platform or when WebView is not available
  if (!WebViewComponent) {
    return (
      <View style={[styles.mapView, styles.mapFallback]}>
        <View style={styles.mapFallbackContent}>
          <Ionicons name="map-outline" size={32} color={Colors.muted} />
          <Text style={styles.mapFallbackCoord}>
            {lat.toFixed(4)}°N, {lng.toFixed(4)}°E
          </Text>
          {nearbyUsers.length > 0 && (
            <Text style={styles.mapFallbackSignals}>
              {nearbyUsers.length} signal{nearbyUsers.length !== 1 ? 's' : ''} nearby
            </Text>
          )}
        </View>
      </View>
    );
  }

  const markersJs = nearbyUsers
    .map(
      (u) =>
        `L.circleMarker([${u.lat}, ${u.lng}], { radius: 8, color: '${u.avatar_color}', fillColor: '${u.avatar_color}', fillOpacity: 0.9, weight: 2 }).addTo(map).bindPopup('<b>${u.display_name}</b><br>→ ${u.destination}');`
    )
    .join('\n');

  const matchLineJs =
    match
      ? `L.polyline([[${lat}, ${lng}], [${match.lat ?? lat}, ${match.lng ?? lng}]], { color: '#00D4AA', weight: 3, dashArray: '8,4', opacity: 0.9 }).addTo(map);`
      : '';

  const html = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body, #map { width: 100%; height: 100vh; background: #F0F0F0; }
  .leaflet-tile-pane { filter: grayscale(0.3) brightness(1.05); }
</style>
</head>
<body>
<div id="map"></div>
<script>
  var map = L.map('map', { zoomControl: false, attributionControl: false }).setView([${lat}, ${lng}], 15);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 20,
    subdomains: 'abcd'
  }).addTo(map);

  // User marker
  var userIcon = L.divIcon({
    html: '<div style="width:20px;height:20px;border-radius:50%;background:#0066FF;border:3px solid white;box-shadow:0 0 8px rgba(0,102,255,0.8);"></div>',
    iconSize: [20, 20],
    className: ''
  });
  L.marker([${lat}, ${lng}], { icon: userIcon }).addTo(map);

  // Nearby users
  ${markersJs}

  // Match line
  ${matchLineJs}
</script>
</body>
</html>`;

  return (
    <WebViewComponent
      source={{ html }}
      style={styles.mapView}
      scrollEnabled={false}
      pointerEvents="none"
    />
  );
}

function NearbyUserCard({ user, myLat, myLng }: { user: UserBroadcast; myLat: number; myLng: number }) {
  const dist = haversineDistance(myLat, myLng, user.lat, user.lng);
  return (
    <View style={styles.signalCard}>
      <View style={[styles.signalAvatar, { backgroundColor: user.avatar_color }]}>
        <Text style={styles.signalInitial}>{user.avatar_initial}</Text>
      </View>
      <View style={styles.signalInfo}>
        <Text style={styles.signalName}>{user.display_name.toUpperCase()}</Text>
        <Text style={styles.signalDest}>→ {user.destination}</Text>
      </View>
      <View style={styles.signalMeta}>
        <Text style={styles.signalDist}>{dist.toFixed(0)}m</Text>
        <View style={styles.signalOnline} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 8,
  },
  greeting: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.muted,
    letterSpacing: 2,
  },
  userName: {
    fontFamily: MonoFont,
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.heading,
    letterSpacing: 2,
    marginTop: 2,
  },
  headerRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  coordBox: {
    backgroundColor: 'rgba(0,0,0,0.06)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  coordText: {
    fontFamily: MonoFont,
    fontSize: 9,
    color: Colors.coordText,
    lineHeight: 14,
  },
  profileBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInitial: {
    fontFamily: MonoFont,
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.white,
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.06)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    flex: 1,
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.body,
    letterSpacing: 0.5,
  },
  ridesLabel: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.muted,
    letterSpacing: 1,
  },
  radarSection: {
    gap: 8,
  },
  radarContainer: {
    height: 240,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    position: 'relative',
  },
  mapView: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  mapFallback: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 0,
  },
  mapFallbackContent: {
    alignItems: 'center',
    gap: 8,
  },
  mapFallbackCoord: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.coordText,
    letterSpacing: 1,
  },
  mapFallbackSignals: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.accent,
    fontWeight: '700',
    letterSpacing: 1,
  },
  radarOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
  },
  axisX: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    fontFamily: MonoFont,
    fontSize: 10,
    color: Colors.coordText,
    fontWeight: '700',
  },
  axisY: {
    position: 'absolute',
    top: 8,
    left: 8,
    fontFamily: MonoFont,
    fontSize: 10,
    color: Colors.coordText,
    fontWeight: '700',
  },
  coordTL: {
    position: 'absolute',
    top: 8,
    right: 8,
    fontFamily: MonoFont,
    fontSize: 9,
    color: Colors.coordText,
  },
  coordBR: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    fontFamily: MonoFont,
    fontSize: 9,
    color: Colors.coordText,
  },
  nearbyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  nearbyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accent,
  },
  nearbyText: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.accent,
    letterSpacing: 1,
    fontWeight: '700',
  },
  inputSection: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  inputLabel: {
    fontFamily: MonoFont,
    fontSize: 10,
    color: Colors.muted,
    letterSpacing: 1.5,
    fontWeight: '700',
    marginBottom: 10,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inputFromDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.primaryLight,
  },
  inputField: {
    flex: 1,
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.primary,
    paddingBottom: 4,
  },
  destinationInput: {
    fontFamily: MonoFont,
    fontSize: FontSize.md,
    color: Colors.heading,
    paddingVertical: 4,
  },
  broadcastBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 15,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  stopBtn: {
    backgroundColor: Colors.error,
    shadowColor: Colors.error,
  },
  broadcastText: {
    fontFamily: MonoFont,
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.white,
    letterSpacing: 1,
  },
  aiCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  aiLabel: {
    fontFamily: MonoFont,
    fontSize: 10,
    color: Colors.primary,
    letterSpacing: 1.5,
    fontWeight: '700',
    flex: 1,
  },
  aiLoading: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  aiLoadingText: {
    fontFamily: MonoFont,
    fontSize: 9,
    color: Colors.primary,
  },
  aiText: {
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    color: Colors.body,
    lineHeight: 20,
  },
  signalsSection: {
    gap: 8,
  },
  sectionLabel: {
    fontFamily: MonoFont,
    fontSize: 10,
    color: Colors.muted,
    letterSpacing: 2,
    fontWeight: '700',
  },
  signalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  signalAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  signalInitial: {
    fontFamily: MonoFont,
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.white,
  },
  signalInfo: {
    flex: 1,
  },
  signalName: {
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.heading,
    letterSpacing: 1,
  },
  signalDest: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.body,
    marginTop: 2,
  },
  signalMeta: {
    alignItems: 'flex-end',
    gap: 4,
  },
  signalDist: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.accent,
    fontWeight: '700',
  },
  signalOnline: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accent,
  },
  quickNav: {
    flexDirection: 'row',
    gap: 10,
  },
  quickItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  quickIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickLabel: {
    fontFamily: MonoFont,
    fontSize: 9,
    fontWeight: '700',
    color: Colors.muted,
    letterSpacing: 1,
    textAlign: 'center',
  },
});
