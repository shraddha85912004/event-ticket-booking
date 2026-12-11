import type { EventSearchParams } from '../types/api';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;

export interface EventFilters {
  name: string;
  venue: string;
  category: string;
  fromDate: string;
  toDate: string;
  minPrice: string;
  maxPrice: string;
}

export const emptyFilters: EventFilters = {
  name: '',
  venue: '',
  category: '',
  fromDate: '',
  toDate: '',
  minPrice: '',
  maxPrice: '',
};

export type FilterErrors = Partial<Record<'fromDate' | 'toDate' | 'minPrice' | 'maxPrice', string>>;

const PRICE_FORMAT_ERROR = 'Enter an amount in rupees, like 499 or 499.50';
const PRICE_RANGE_ERROR = 'Minimum price must not exceed maximum price';
const DATE_RANGE_ERROR = 'End date must not be before start date';
const MAX_PAISE = 999_999_999;

export function hasActiveFilters(filters: EventFilters): boolean {
  return Object.values(filters).some((value) => value.trim() !== '');
}

function rupeesToPaise(text: string): number | null {
  const value = text.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const paise = Math.round(Number(value) * 100);
  return paise <= MAX_PAISE ? paise : null;
}

export function validateFilters(filters: EventFilters): FilterErrors {
  const errors: FilterErrors = {};
  const minText = filters.minPrice.trim();
  const maxText = filters.maxPrice.trim();
  const minPaise = minText ? rupeesToPaise(minText) : null;
  const maxPaise = maxText ? rupeesToPaise(maxText) : null;

  if (minText && minPaise === null) errors.minPrice = PRICE_FORMAT_ERROR;
  if (maxText && maxPaise === null) errors.maxPrice = PRICE_FORMAT_ERROR;
  if (minPaise !== null && maxPaise !== null && minPaise > maxPaise) {
    errors.minPrice = PRICE_RANGE_ERROR;
  }
  if (filters.fromDate && filters.toDate && filters.toDate < filters.fromDate) {
    errors.toDate = DATE_RANGE_ERROR;
  }
  return errors;
}

function localDayBoundary(date: string, boundary: 'start' | 'end'): string | undefined {
  if (!date) return undefined;
  const [year, month, day] = date.split('-').map(Number);
  const moment =
    boundary === 'start'
      ? new Date(year, month - 1, day, 0, 0, 0, 0)
      : new Date(year, month - 1, day, 23, 59, 59, 999);
  return Number.isNaN(moment.getTime()) ? undefined : moment.toISOString();
}

export function toSearchParams(filters: EventFilters): EventSearchParams {
  const params: EventSearchParams = {};

  const name = filters.name.trim();
  const venue = filters.venue.trim();
  const category = filters.category.trim();
  if (name) params.name = name;
  if (venue) params.venue = venue;
  if (category) params.category = category;

  const from = localDayBoundary(filters.fromDate, 'start');
  const to = localDayBoundary(filters.toDate, 'end');
  if (from) params.from = from;
  if (to) params.to = to;

  const minPaise = rupeesToPaise(filters.minPrice);
  const maxPaise = rupeesToPaise(filters.maxPrice);
  if (minPaise !== null) params.minPrice = minPaise;
  if (maxPaise !== null) params.maxPrice = maxPaise;

  return params;
}
