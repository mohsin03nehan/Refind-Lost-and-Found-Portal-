import { RotateCcw, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { inputClass, labelClass } from '../auth/AuthCard'
import type { Category } from '../../types/database'

export interface ItemFilterValues {
  q: string
  category: string // category UUID, '' = all categories
  location: string
  status: string // '' = any public status
  from: string
  to: string
  sort: string
}

export const EMPTY_FILTER_VALUES: ItemFilterValues = {
  q: '',
  category: '',
  location: '',
  status: '',
  from: '',
  to: '',
  sort: 'newest',
}

interface ItemFiltersProps {
  values: ItemFilterValues
  categories: Category[]
  onChange: (patch: Partial<ItemFilterValues>) => void
  onClear: () => void
}

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Any status' },
  { value: 'active', label: 'Active' },
  { value: 'claimed', label: 'Claimed' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'returned', label: 'Returned' },
]

const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: 'newest', label: 'Newest reports first' },
  { value: 'oldest', label: 'Oldest reports first' },
  { value: 'item_date_desc', label: 'Item date — newest first' },
  { value: 'item_date_asc', label: 'Item date — oldest first' },
]

/**
 * Filter bar for the browse pages. Values are controlled by the parent
 * page through the URL search params; text inputs are debounced so
 * typing does not fire a database query on every keystroke.
 */
export function ItemFilters({
  values,
  categories,
  onChange,
  onClear,
}: ItemFiltersProps) {
  const [searchText, setSearchText] = useState(values.q)
  const [locationText, setLocationText] = useState(values.location)
  const firstRender = useRef(true)

  // Keep local text state in sync when params change from outside
  // (e.g. a Home category link, or Clear filters).
  useEffect(() => {
    setSearchText(values.q)
  }, [values.q])
  useEffect(() => {
    setLocationText(values.location)
  }, [values.location])

  // Debounced propagation of the two text inputs.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const t = setTimeout(() => {
      if (searchText !== values.q) onChange({ q: searchText })
      if (locationText !== values.location) onChange({ location: locationText })
    }, 450)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText, locationText])

  const hasActiveFilters =
    values.q !== '' ||
    values.category !== '' ||
    values.location !== '' ||
    values.status !== '' ||
    values.from !== '' ||
    values.to !== '' ||
    values.sort !== 'newest'

  return (
    <div className="rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 p-4 shadow-sm sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor="filter-q" className={labelClass}>
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-text/45" />
            <input
              id="filter-q"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Title, description, location…"
              className={`${inputClass(false)} pl-9`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-category" className={labelClass}>
            Category
          </label>
          <select
            id="filter-category"
            value={values.category}
            onChange={(e) => onChange({ category: e.target.value })}
            className={inputClass(false)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-location" className={labelClass}>
            Location
          </label>
          <input
            id="filter-location"
            value={locationText}
            onChange={(e) => setLocationText(e.target.value)}
            placeholder="e.g. Library, Hostel, Main Gate"
            className={inputClass(false)}
          />
        </div>

        <div>
          <label htmlFor="filter-status" className={labelClass}>
            Status
          </label>
          <select
            id="filter-status"
            value={values.status}
            onChange={(e) => onChange({ status: e.target.value })}
            className={inputClass(false)}
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="filter-from" className={labelClass}>
              Date from
            </label>
            <input
              id="filter-from"
              type="date"
              value={values.from}
              onChange={(e) => onChange({ from: e.target.value })}
              className={inputClass(false)}
            />
          </div>
          <div>
            <label htmlFor="filter-to" className={labelClass}>
              Date to
            </label>
            <input
              id="filter-to"
              type="date"
              value={values.to}
              onChange={(e) => onChange({ to: e.target.value })}
              className={inputClass(false)}
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-sort" className={labelClass}>
            Sort by
          </label>
          <select
            id="filter-sort"
            value={values.sort}
            onChange={(e) => onChange({ sort: e.target.value })}
            className={inputClass(false)}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-teal-dark dark:text-teal transition-colors hover:bg-teal/10"
          >
            <RotateCcw className="h-4 w-4" />
            Clear filters
          </button>
        </div>
      )}
    </div>
  )
}
