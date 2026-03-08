export interface Vehicle {
  make: string;
  model: string;
  year: string;
  color: string;
  licensePlate: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  rating: number;
  ridesGiven: number;
  ridesTaken: number;
  co2Saved: number;
  bio: string;
  vehicle: Vehicle;
  avatarColor: string;
  joinedDate: string;
}

export interface Ride {
  id: string;
  driverId: string;
  driverName: string;
  driverRating: number;
  driverAvatarColor: string;
  driverRidesGiven: number;
  from: string;
  to: string;
  date: string;
  time: string;
  seats: number;
  seatsAvailable: number;
  price: number;
  isEco: boolean;
  notes: string;
  distance: string;
  duration: string;
  waypoints: string[];
  fromLat: number;
  fromLng: number;
  toLat: number;
  toLng: number;
  postedAt: string;
}

export interface JoinedRide {
  rideId: string;
  joinedAt: string;
  status: 'upcoming' | 'completed' | 'cancelled';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface Feedback {
  id: string;
  rating: number;
  category: string;
  message: string;
  timestamp: string;
}

export type TimeSlot = 'all' | 'morning' | 'afternoon' | 'evening';

export interface FilterOptions {
  timeSlot: TimeSlot;
  maxPrice: number;
  minSeats: number;
  ecoOnly: boolean;
}

export interface OfferFormData {
  from: string;
  to: string;
  date: string;
  time: string;
  seats: number;
  price: number;
  notes: string;
  isEco: boolean;
}
