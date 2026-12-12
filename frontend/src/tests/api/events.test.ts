import { bookEvent, listUpcoming, searchEvents } from '../../api/events';
import { makeBooking, makeEvent } from '../helpers/eventFixtures';
import { mockApiResponse } from '../helpers/mockAdapter';

describe('listUpcoming', () => {
  it('GETs /events and returns the events', async () => {
    const events = [makeEvent(), makeEvent({ id: 'event-2' })];
    const { requests } = mockApiResponse(200, events);

    await expect(listUpcoming()).resolves.toEqual(events);

    expect(requests[0].method).toBe('get');
    expect(requests[0].url).toBe('/events');
  });

  it('rejects when the API fails', async () => {
    mockApiResponse(500, { error: 'Server exploded' });

    await expect(listUpcoming()).rejects.toBeDefined();
  });
});

describe('searchEvents', () => {
  it('GETs /events/search with the filters as query params and returns the events', async () => {
    const events = [makeEvent()];
    const { requests } = mockApiResponse(200, events);
    const params = {
      name: 'rock',
      category: 'concert',
      from: '2027-01-15T00:00:00.000Z',
      minPrice: 10_000,
      maxPrice: 200_000,
    };

    await expect(searchEvents(params)).resolves.toEqual(events);

    expect(requests[0].method).toBe('get');
    expect(requests[0].url).toBe('/events/search');
    expect(requests[0].params).toEqual(params);
  });
});

describe('bookEvent', () => {
  it('POSTs the ticket count to /events/:id/book and returns the booking', async () => {
    const booking = makeBooking({ tickets: 3 });
    const { requests } = mockApiResponse(201, booking);

    await expect(bookEvent('event-1', 3)).resolves.toEqual(booking);

    expect(requests[0].method).toBe('post');
    expect(requests[0].url).toBe('/events/event-1/book');
    expect(JSON.parse(requests[0].data)).toEqual({ tickets: 3 });
  });

  it('rejects when the booking is refused', async () => {
    mockApiResponse(409, { error: 'This event is sold out' });

    await expect(bookEvent('event-1', 1)).rejects.toMatchObject({ response: { status: 409 } });
  });
});
