import type { Booking, BookingWithEvent } from '../types/api';
import { apiClient } from './client';

export async function getMyBookings(): Promise<BookingWithEvent[]> {
  const { data } = await apiClient.get<BookingWithEvent[]>('/bookings/me');
  return data;
}

export async function cancelBooking(bookingId: string): Promise<Booking> {
  const { data } = await apiClient.post<Booking>(`/bookings/${encodeURIComponent(bookingId)}/cancel`);
  return data;
}
