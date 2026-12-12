import { cancelBooking, getMyBookings } from '../../api/bookings';
import { makeBooking } from '../helpers/eventFixtures';
import { mockApiResponse } from '../helpers/mockAdapter';

describe('getMyBookings', () => {
  it('GETs /bookings/me and returns the bookings', async () => {
    const bookings = [makeBooking(), makeBooking({ id: 'booking-2' })];
    const { requests } = mockApiResponse(200, bookings);

    await expect(getMyBookings()).resolves.toEqual(bookings);

    expect(requests[0].method).toBe('get');
    expect(requests[0].url).toBe('/bookings/me');
  });

  it('rejects when the API fails', async () => {
    mockApiResponse(500, { error: 'Server exploded' });

    await expect(getMyBookings()).rejects.toBeDefined();
  });
});

describe('cancelBooking', () => {
  it('POSTs to /bookings/:id/cancel and returns the cancelled booking', async () => {
    const cancelled = makeBooking({ id: 'booking-1', status: 'CANCELLED' });
    const { requests } = mockApiResponse(200, cancelled);

    await expect(cancelBooking('booking-1')).resolves.toEqual(cancelled);

    expect(requests[0].method).toBe('post');
    expect(requests[0].url).toBe('/bookings/booking-1/cancel');
  });

  it('rejects when the cancellation is refused', async () => {
    mockApiResponse(409, { error: 'This booking is already cancelled' });

    await expect(cancelBooking('booking-1')).rejects.toMatchObject({ response: { status: 409 } });
  });
});
