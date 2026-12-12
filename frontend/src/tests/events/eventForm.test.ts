import {
  emptyEventForm,
  EventFormValues,
  toEventInput,
  toEventUpdateInput,
  toFormValues,
  validateEventForm,
} from '../../events/eventForm';
import { makeEvent } from '../helpers/eventFixtures';

const valid: EventFormValues = {
  code: 'CONF-2027',
  name: 'Eventora DevSummit',
  venue: 'Bangalore International Centre',
  category: 'conference',
  startsAt: '2099-06-15T19:30',
  price: '499',
  seatsAvailable: '100',
};
const withValues = (overrides: Partial<EventFormValues>): EventFormValues => ({ ...valid, ...overrides });

const PRICE_FORMAT_ERROR = 'Enter an amount in rupees, like 499 or 499.50';

describe('validateEventForm - required fields', () => {
  it('accepts a complete form in both modes', () => {
    expect(validateEventForm(valid, 'create')).toEqual({});
    expect(validateEventForm(valid, 'edit')).toEqual({});
  });

  it('asks for everything on an empty create form', () => {
    expect(validateEventForm(emptyEventForm, 'create')).toEqual({
      code: 'Enter an event code',
      name: 'Enter the event name',
      venue: 'Enter the venue',
      category: 'Choose a category',
      startsAt: 'Choose the date and time',
      price: 'Enter a price in rupees (0 for a free event)',
      seatsAvailable: 'Enter a whole number of seats',
    });
  });

  it('does not ask for seats when editing', () => {
    const errors = validateEventForm(emptyEventForm, 'edit');

    expect(errors).not.toHaveProperty('seatsAvailable');
    expect(Object.keys(errors)).toHaveLength(6);
  });

  it.each([
    ['a blank code', { code: '   ' }, 'code', 'Enter an event code'],
    ['a blank name', { name: ' ' }, 'name', 'Enter the event name'],
    ['a blank venue', { venue: ' ' }, 'venue', 'Enter the venue'],
    ['no category', { category: '' }, 'category', 'Choose a category'],
    ['no start time', { startsAt: '' }, 'startsAt', 'Choose the date and time'],
    ['an unparseable start time', { startsAt: 'garbage' }, 'startsAt', 'Choose the date and time'],
  ])('rejects %s', (_label, overrides, field, message) => {
    expect(validateEventForm(withValues(overrides), 'create')).toEqual({ [field]: message });
  });
});

describe('validateEventForm - price', () => {
  it.each(['0', '499', '499.5', '499.50', '100000'])('accepts "%s"', (price) => {
    expect(validateEventForm(withValues({ price }), 'create')).toEqual({});
  });

  it.each(['abc', '-5', '12.345', '1,000', '1e3', '.5'])('rejects "%s" as not an amount', (price) => {
    expect(validateEventForm(withValues({ price }), 'create')).toEqual({ price: PRICE_FORMAT_ERROR });
  });

  it('rejects a price above the maximum of ₹1,00,000', () => {
    expect(validateEventForm(withValues({ price: '100000.01' }), 'create')).toEqual({
      price: 'Price can be at most ₹1,00,000',
    });
  });
});

describe('validateEventForm - seats (create only)', () => {
  it.each(['1', '100', '1000000'])('accepts "%s"', (seatsAvailable) => {
    expect(validateEventForm(withValues({ seatsAvailable }), 'create')).toEqual({});
  });

  it.each(['', 'abc', '2.5', '1e3'])('rejects "%s" as not a whole number', (seatsAvailable) => {
    expect(validateEventForm(withValues({ seatsAvailable }), 'create')).toEqual({
      seatsAvailable: 'Enter a whole number of seats',
    });
  });

  it.each(['0', '-3'])('rejects "%s" as less than 1', (seatsAvailable) => {
    expect(validateEventForm(withValues({ seatsAvailable }), 'create')).toEqual({
      seatsAvailable: 'Add at least 1 seat',
    });
  });

  it('rejects more than 10,00,000 seats', () => {
    expect(validateEventForm(withValues({ seatsAvailable: '1000001' }), 'create')).toEqual({
      seatsAvailable: 'An event can have at most 10,00,000 seats',
    });
  });

  it('ignores the seats value entirely when editing', () => {
    expect(validateEventForm(withValues({ seatsAvailable: 'garbage' }), 'edit')).toEqual({});
  });
});

describe('toFormValues', () => {
  it('turns an event into form values: local start time, price in rupees', () => {
    const event = makeEvent({
      startsAt: new Date(2099, 5, 15, 19, 30).toISOString(),
      price: 49_950,
      seatsAvailable: 25,
    });

    expect(toFormValues(event)).toEqual({
      code: 'ROCK-1',
      name: 'Rock Night Live',
      venue: 'Phoenix Arena, Mumbai',
      category: 'concert',
      startsAt: '2099-06-15T19:30',
      price: '499.50',
      seatsAvailable: '25',
    });
  });

  it('shows whole-rupee prices without decimals', () => {
    expect(toFormValues(makeEvent({ price: 149_900 })).price).toBe('1499');
    expect(toFormValues(makeEvent({ price: 0 })).price).toBe('0');
  });
});

describe('toEventUpdateInput', () => {
  const values = withValues({
    code: ' conf-2027 ',
    name: ' Eventora DevSummit ',
    venue: ' Bangalore International Centre ',
    category: ' Conference ',
    price: '499.50',
  });

  it('trims text, upper-cases the code, lower-cases the category and converts to paise and ISO', () => {
    expect(toEventUpdateInput(values)).toEqual({
      code: 'CONF-2027',
      name: 'Eventora DevSummit',
      venue: 'Bangalore International Centre',
      category: 'conference',
      startsAt: new Date(2099, 5, 15, 19, 30).toISOString(),
      price: 49_950,
    });
  });

  it('never includes seats', () => {
    expect(toEventUpdateInput(values)).not.toHaveProperty('seatsAvailable');
  });
});

describe('toEventInput', () => {
  it('is the update input plus the seat count as a number', () => {
    expect(toEventInput(withValues({ seatsAvailable: ' 100 ' }))).toEqual({
      ...toEventUpdateInput(valid),
      seatsAvailable: 100,
    });
  });
});
