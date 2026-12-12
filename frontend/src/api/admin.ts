import type { EventInput, EventItem, EventUpdateInput } from '../types/api';
import { apiClient } from './client';

/** Creates a new event (admin only). */
export async function createEvent(input: EventInput): Promise<EventItem> {
  const { data } = await apiClient.post<EventItem>('/events', input);
  return data;
}

/** Updates an existing event's details (admin only; seats are never overwritten). */
export async function updateEvent(id: string, input: EventUpdateInput): Promise<EventItem> {
  const { data } = await apiClient.put<EventItem>(`/events/${id}`, input);
  return data;
}

/** Deletes an event by ID (admin only; rejected if bookings exist). */
export async function deleteEvent(id: string): Promise<void> {
  await apiClient.delete(`/events/${id}`);
}

/** Adds seats to an event's available capacity (admin only). */
export async function addSeats(id: string, seats: number): Promise<EventItem> {
  const { data } = await apiClient.post<EventItem>(`/events/${id}/add-seats`, { seats });
  return data;
}
