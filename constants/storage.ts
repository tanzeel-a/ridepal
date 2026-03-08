import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, Ride, JoinedRide, ChatMessage, Feedback } from './types';
import { DEFAULT_USER } from './mockData';

const KEYS = {
  ONBOARDING: 'ridepal_onboarding_seen',
  USER: 'ridepal_user',
  RIDES: 'ridepal_rides',
  JOINED_RIDES: 'ridepal_joined_rides',
  CHAT_HISTORY: 'ridepal_chat_history',
  FEEDBACKS: 'ridepal_feedbacks',
};

// Onboarding
export async function getOnboardingSeen(): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(KEYS.ONBOARDING);
    return val === 'true';
  } catch {
    return false;
  }
}

export async function setOnboardingSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.ONBOARDING, 'true');
  } catch {}
}

// User
export async function getUser(): Promise<User> {
  try {
    const val = await AsyncStorage.getItem(KEYS.USER);
    if (val) return JSON.parse(val) as User;
    return DEFAULT_USER;
  } catch {
    return DEFAULT_USER;
  }
}

export async function saveUser(user: User): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
  } catch {}
}

// Rides (user-posted rides)
export async function getPostedRides(): Promise<Ride[]> {
  try {
    const val = await AsyncStorage.getItem(KEYS.RIDES);
    if (val) return JSON.parse(val) as Ride[];
    return [];
  } catch {
    return [];
  }
}

export async function savePostedRide(ride: Ride): Promise<void> {
  try {
    const rides = await getPostedRides();
    const updated = [ride, ...rides];
    await AsyncStorage.setItem(KEYS.RIDES, JSON.stringify(updated));
  } catch {}
}

export async function updateRideSeat(rideId: string): Promise<void> {
  try {
    const rides = await getPostedRides();
    const updated = rides.map(r =>
      r.id === rideId
        ? { ...r, seatsAvailable: Math.max(0, r.seatsAvailable - 1) }
        : r
    );
    await AsyncStorage.setItem(KEYS.RIDES, JSON.stringify(updated));
  } catch {}
}

// Joined Rides
export async function getJoinedRides(): Promise<JoinedRide[]> {
  try {
    const val = await AsyncStorage.getItem(KEYS.JOINED_RIDES);
    if (val) return JSON.parse(val) as JoinedRide[];
    return [];
  } catch {
    return [];
  }
}

export async function joinRide(rideId: string): Promise<void> {
  try {
    const joined = await getJoinedRides();
    const already = joined.find(j => j.rideId === rideId);
    if (already) return;
    const newJoined: JoinedRide = {
      rideId,
      joinedAt: new Date().toISOString(),
      status: 'upcoming',
    };
    await AsyncStorage.setItem(KEYS.JOINED_RIDES, JSON.stringify([...joined, newJoined]));
  } catch {}
}

export async function isRideJoined(rideId: string): Promise<boolean> {
  try {
    const joined = await getJoinedRides();
    return joined.some(j => j.rideId === rideId);
  } catch {
    return false;
  }
}

// Chat History
export async function getChatHistory(): Promise<ChatMessage[]> {
  try {
    const val = await AsyncStorage.getItem(KEYS.CHAT_HISTORY);
    if (val) return JSON.parse(val) as ChatMessage[];
    return [];
  } catch {
    return [];
  }
}

export async function saveChatHistory(messages: ChatMessage[]): Promise<void> {
  try {
    // Keep last 50 messages
    const trimmed = messages.slice(-50);
    await AsyncStorage.setItem(KEYS.CHAT_HISTORY, JSON.stringify(trimmed));
  } catch {}
}

export async function clearChatHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEYS.CHAT_HISTORY);
  } catch {}
}

// Feedback
export async function getFeedbacks(): Promise<Feedback[]> {
  try {
    const val = await AsyncStorage.getItem(KEYS.FEEDBACKS);
    if (val) return JSON.parse(val) as Feedback[];
    return [];
  } catch {
    return [];
  }
}

export async function saveFeedback(feedback: Feedback): Promise<void> {
  try {
    const feedbacks = await getFeedbacks();
    await AsyncStorage.setItem(KEYS.FEEDBACKS, JSON.stringify([...feedbacks, feedback]));
  } catch {}
}
