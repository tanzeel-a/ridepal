import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Ride, JoinedRide } from '@/constants/types';
import { MOCK_RIDES } from '@/constants/mockData';
import {
  getUser,
  saveUser,
  getPostedRides,
  savePostedRide,
  getJoinedRides,
  joinRide as joinRideStorage,
  isRideJoined,
} from '@/constants/storage';

interface AppContextType {
  user: User | null;
  allRides: Ride[];
  joinedRides: JoinedRide[];
  postedRides: Ride[];
  updateUser: (user: User) => Promise<void>;
  addRide: (ride: Ride) => Promise<void>;
  joinRide: (rideId: string) => Promise<void>;
  checkJoined: (rideId: string) => boolean;
  refreshRides: () => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [postedRides, setPostedRides] = useState<Ride[]>([]);
  const [joinedRides, setJoinedRides] = useState<JoinedRide[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [u, pr, jr] = await Promise.all([
      getUser(),
      getPostedRides(),
      getJoinedRides(),
    ]);
    setUser(u);
    setPostedRides(pr);
    setJoinedRides(jr);
  };

  const updateUser = useCallback(async (updated: User) => {
    await saveUser(updated);
    setUser(updated);
  }, []);

  const addRide = useCallback(async (ride: Ride) => {
    await savePostedRide(ride);
    setPostedRides(prev => [ride, ...prev]);
  }, []);

  const joinRide = useCallback(async (rideId: string) => {
    await joinRideStorage(rideId);
    const updated = await getJoinedRides();
    setJoinedRides(updated);
  }, []);

  const checkJoined = useCallback((rideId: string) => {
    return joinedRides.some(j => j.rideId === rideId);
  }, [joinedRides]);

  const refreshRides = useCallback(async () => {
    const [pr, jr] = await Promise.all([getPostedRides(), getJoinedRides()]);
    setPostedRides(pr);
    setJoinedRides(jr);
  }, []);

  // All rides = mock + user posted
  const allRides = [...postedRides, ...MOCK_RIDES];

  return (
    <AppContext.Provider value={{
      user,
      allRides,
      joinedRides,
      postedRides,
      updateUser,
      addRide,
      joinRide,
      checkJoined,
      refreshRides,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
