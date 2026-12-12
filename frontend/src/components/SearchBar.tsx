import { ChangeEvent, FormEvent, useState } from 'react';
import {
  CalendarDays,
  ChevronDown,
  IndianRupee,
  LayoutGrid,
  MapPin,
  RotateCcw,
  Search,
} from 'lucide-react';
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

const FIELD_STYLE = `
  [&_label]:mb-2
  [&_label]:text-xs
  [&_label]:font-semibold
  [&_label]:text-slate-600
  [&_input]:h-12
  [&_input]:rounded-xl
  [&_input]:border-violet-100
  [&_input]:bg-violet-50/40
  [&_input]:pl-10
  [&_input]:text-sm
  [&_input]:shadow-none
  [&_input]:transition-all
  [&_input]:duration-200
  [&_input:focus]:border-violet-400
  [&_input:focus]:bg-white
  [&_input:focus]:ring-2
  [&_input:focus]:ring-violet-100
`;

const ICON_STYLE = 'pointer-events-none absolute left-3 top-[39px] z-10 text-violet-400';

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
      className="rounded-2xl bg-white/60 backdrop-blur-xl"
    >
      <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`relative ${FIELD_STYLE}`}>
          <Search size={17} aria-hidden="true" className={ICON_STYLE} />
          <FormField id="search-name" label="Name" {...bind('name')} />
        </div>

        <div className={`relative ${FIELD_STYLE}`}>
          <MapPin size={17} aria-hidden="true" className={ICON_STYLE} />
          <FormField id="search-venue" label="Venue" {...bind('venue')} />
        </div>

        <div>
          <label htmlFor="search-category" className="mb-2 block text-xs font-semibold text-slate-600">
            Category
          </label>
          <div className="relative">
            <LayoutGrid
              size={17}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-violet-400"
            />
            <select
              id="search-category"
              {...bind('category')}
              className="block h-12 w-full appearance-none rounded-xl border border-violet-100 bg-violet-50/40 pl-10 pr-9 text-sm text-slate-800 outline-none transition-all duration-200 hover:border-violet-200 focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
            >
              <option value="">All categories</option>
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </option>
              ))}
            </select>
            <ChevronDown
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>
        </div>

        <div className={`relative ${FIELD_STYLE}`}>
          <CalendarDays size={17} aria-hidden="true" className={ICON_STYLE} />
          <FormField
            id="search-from"
            label="From date"
            type="date"
            {...bind('fromDate')}
            error={errors.fromDate}
          />
        </div>

        <div className={`relative ${FIELD_STYLE}`}>
          <CalendarDays size={17} aria-hidden="true" className={ICON_STYLE} />
          <FormField
            id="search-to"
            label="To date"
            type="date"
            {...bind('toDate')}
            error={errors.toDate}
          />
        </div>

        <div className={`relative ${FIELD_STYLE}`}>
          <IndianRupee size={17} aria-hidden="true" className={ICON_STYLE} />
          <FormField
            id="search-min-price"
            label="Min price (₹)"
            inputMode="decimal"
            {...bind('minPrice')}
            error={errors.minPrice}
          />
        </div>

        <div className={`relative ${FIELD_STYLE}`}>
          <IndianRupee size={17} aria-hidden="true" className={ICON_STYLE} />
          <FormField
            id="search-max-price"
            label="Max price (₹)"
            inputMode="decimal"
            {...bind('maxPrice')}
            error={errors.maxPrice}
          />
        </div>

        <div className="flex items-start gap-3 pt-6">
          <button
            type="submit"
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition-all duration-200 hover:from-violet-700 hover:to-indigo-700 hover:shadow-violet-300 active:scale-[0.98]"
          >
            <Search size={17} aria-hidden="true" />
            Search
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-violet-100 bg-white px-4 text-sm font-semibold text-slate-600 shadow-sm transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:scale-[0.98]"
          >
            <RotateCcw size={16} aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>
    </form>
  );
}
