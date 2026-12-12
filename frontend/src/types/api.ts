export type Role = 'USER' | 'ADMIN';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

/** Named EventItem so it never shadows the DOM's global Event interface. */
export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: number; // paise
  seatsAvailable: number;
  /** Poster: an uploaded file path ("/uploads/<file>") or an absolute http(s) URL. Absent or null when none. */
  imageUrl?: string | null;
}

export type EventInput = Omit<EventItem, 'id'>;
export type EventUpdateInput = Omit<EventInput, 'seatsAvailable'>;

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface AddSeatsInput {
  seats: number;
}

export interface BookTicketsInput {
  tickets: number;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number; // paise
  bookedAt: string;
  status: BookingStatus;
}

export type EventSummary = Omit<EventItem, 'seatsAvailable'>;

export interface BookingWithEvent extends Booking {
  event: EventSummary;
  cancellable: boolean;
}

export interface ApiErrorBody {
  error: string;
}
