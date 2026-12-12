import { addSeats, createEvent, deleteEvent, updateEvent } from '../../api/admin';
import { makeEvent } from '../helpers/eventFixtures';
import { mockApiResponse } from '../helpers/mockAdapter';

const eventInput = {
  code: 'CONF-2027',
  name: 'Eventora DevSummit',
  venue: 'Bangalore International Centre',
  category: 'conference',
  startsAt: '2099-06-15T13:30:00.000Z',
  price: 49_950,
  seatsAvailable: 100,
};

describe('createEvent', () => {
  it('POSTs the event to /events and returns the created event', async () => {
    const created = makeEvent({ id: 'event-new' });
    const { requests } = mockApiResponse(201, created);

    await expect(createEvent(eventInput)).resolves.toEqual(created);

    expect(requests[0].method).toBe('post');
    expect(requests[0].url).toBe('/events');
    expect(JSON.parse(requests[0].data)).toEqual(eventInput);
  });

  it('rejects when the event is refused', async () => {
    mockApiResponse(409, { error: 'An event with code "CONF-2027" already exists' });

    await expect(createEvent(eventInput)).rejects.toMatchObject({ response: { status: 409 } });
  });
});

describe('updateEvent', () => {
  it('PUTs the editable fields to /events/:id and returns the updated event', async () => {
    const updated = makeEvent({ id: 'event-1', name: 'Renamed' });
    const { requests } = mockApiResponse(200, updated);
    const { seatsAvailable: _seats, ...update } = eventInput;

    await expect(updateEvent('event-1', update)).resolves.toEqual(updated);

    expect(requests[0].method).toBe('put');
    expect(requests[0].url).toBe('/events/event-1');
    expect(JSON.parse(requests[0].data)).toEqual(update);
  });
});

describe('deleteEvent', () => {
  it('DELETEs /events/:id and resolves with nothing', async () => {
    const { requests } = mockApiResponse(204, '');

    await expect(deleteEvent('event-1')).resolves.toBeUndefined();

    expect(requests[0].method).toBe('delete');
    expect(requests[0].url).toBe('/events/event-1');
  });

  it('rejects when the event cannot be deleted', async () => {
    mockApiResponse(409, { error: 'Cannot delete an event that has bookings' });

    await expect(deleteEvent('event-1')).rejects.toMatchObject({ response: { status: 409 } });
  });
});

describe('addSeats', () => {
  it('POSTs the seat count to /events/:id/add-seats and returns the updated event', async () => {
    const updated = makeEvent({ id: 'event-1', seatsAvailable: 75 });
    const { requests } = mockApiResponse(200, updated);

    await expect(addSeats('event-1', 50)).resolves.toEqual(updated);

    expect(requests[0].method).toBe('post');
    expect(requests[0].url).toBe('/events/event-1/add-seats');
    expect(JSON.parse(requests[0].data)).toEqual({ seats: 50 });
  });
});
