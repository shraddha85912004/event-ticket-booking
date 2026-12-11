import type { Booking, BookTicketsInput, EventItem, EventSearchParams } from '../types/api';
import { apiClient } from './client';

export async function listUpcoming(): Promise<EventItem[]> {
  const { data } = await apiClient.get<EventItem[]>('/events');
  return data;
}

export async function searchEvents(params: EventSearchParams): Promise<EventItem[]> {
  const { data } = await apiClient.get<EventItem[]>('/events/search', { params });
  return data;
}

export async function bookEvent(eventId: string, tickets: number): Promise<Booking> {
  const body: BookTicketsInput = { tickets };
  const { data } = await apiClient.post<Booking>(`/events/${encodeURIComponent(eventId)}/book`, body);
  return data;
}
