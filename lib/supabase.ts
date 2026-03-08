import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});

// Haversine distance in meters
export function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Check if coordinates are within India bounding box
export function isInIndia(lat: number, lng: number): boolean {
  return lat >= 6.4 && lat <= 37.6 && lng >= 68.1 && lng <= 97.4;
}

export type UserBroadcast = {
  id: string;
  user_id: string;
  display_name: string;
  avatar_color: string;
  avatar_initial: string;
  lat: number;
  lng: number;
  destination: string;
  dest_lat?: number;
  dest_lng?: number;
  is_active: boolean;
  created_at: string;
};

export type Match = {
  id: string;
  user1_id: string;
  user2_id: string;
  user1_name: string;
  user2_name: string;
  destination: string;
  match_code: string;
  lat?: number;
  lng?: number;
  meeting_point?: string;
  fare_estimate?: number;
  split_amount?: number;
  currency: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  created_at: string;
};

export type RideCounter = {
  id: string;
  user_id: string;
  rides_used: number;
  free_rides_limit: number;
  is_premium: boolean;
  subscription_tier?: string;
};
