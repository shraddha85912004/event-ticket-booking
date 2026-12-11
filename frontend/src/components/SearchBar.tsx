import { ChangeEvent, FormEvent, useState } from 'react';
import {
  emptyFilters,
  EVENT_CATEGORIES,
  EventFilters,
  FilterErrors,
  validateFilters,
} from '../events/filters';
import { FormField } from './FormField';

interface SearchBarProps {
  onSearch: (filters: EventFilters) => void;
}

export function SearchBar({ onSearch }: SearchBarProps) {
  const [values, setValues] = useState<EventFilters>(emptyFilters);
  const [errors, setErrors] = useState<FilterErrors>({});

  const bind = (field: keyof EventFilters) => ({
    value: values[field],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setValues((current) => ({ ...current, [field]: event.target.value })),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateFilters(values);
    setErrors(found);
    if (Object.keys(found).length === 0) onSearch(values);
  }

  function handleReset() {
    setValues(emptyFilters);
    setErrors({});
    onSearch(emptyFilters);
  }

  return (
    <form
      role="search"
      aria-label="Search events"
      noValidate
      onSubmit={handleSubmit}
      className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <FormField id="search-name" label="Name" {...bind('name')} />
        <FormField id="search-venue" label="Venue" {...bind('venue')} />

        <div>
          <label htmlFor="search-category" className="block text-sm font-medium text-slate-700">
            Category
          </label>
          <select
            id="search-category"
            {...bind('category')}
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
          >
            <option value="">All categories</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <FormField id="search-from" label="From date" type="date" {...bind('fromDate')} error={errors.fromDate} />
        <FormField id="search-to" label="To date" type="date" {...bind('toDate')} error={errors.toDate} />
        <FormField
          id="search-min-price"
          label="Min price (₹)"
          inputMode="decimal"
          {...bind('minPrice')}
          error={errors.minPrice}
        />
        <FormField
          id="search-max-price"
          label="Max price (₹)"
          inputMode="decimal"
          {...bind('maxPrice')}
          error={errors.maxPrice}
        />

        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-indigo-500"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Reset
          </button>
        </div>
      </div>
    </form>
  );
}
