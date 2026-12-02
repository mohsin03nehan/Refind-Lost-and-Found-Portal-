import { LayoutGrid, SearchX } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ErrorBanner } from '../../components/auth/AuthCard'
import { ItemCard } from '../../components/items/ItemCard'
import {
  ItemFilters,
  type ItemFilterValues,
} from '../../components/items/ItemFilters'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import { CATEGORIES } from '../../lib/constants'
import {
  getCategories,
  getItems,
  type ItemSort,
  type PublicItemReport,
} from '../../services/itemService'
import type { Category, ReportStatus, ReportType } from '../../types/database'

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const VALID_STATUSES: ReportStatus[] = [
  'active',
  'claimed',
  'resolved',
  'returned',
]
const VALID_SORTS: ItemSort[] = [
  'newest',
  'oldest',
  'item_date_desc',
  'item_date_asc',
]

interface BrowseItemsProps {
  /** When set (Lost Items / Found Items pages), the type is fixed and the type tabs are hidden. */
  forcedType?: ReportType
}

/**
 * Browse / search / filter page (Modules 5 + 6). All state lives in the
 * URL search params (q, type, category, categoryName, location, status,
 * from, to, sort) so links from Home and the navbar land pre-filtered,
 * and every result comes live from Supabase — never a hardcoded array.
 */
export function BrowseItems({ forcedType }: BrowseItemsProps) {
  const [searchParams, setSearchParams] = useSearchParams()

  const [categories, setCategories] = useState<Category[]>([])
  const [categoriesLoaded, setCategoriesLoaded] = useState(false)

  const [items, setItems] = useState<PublicItemReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    getCategories()
      .then((rows) => {
        if (!active) return
        setCategories(rows)
        setCategoriesLoaded(true)
      })
      .catch(() => {
        // Category filtering degrades gracefully; items still load.
        if (active) setCategoriesLoaded(true)
      })
    return () => {
      active = false
    }
  }, [])

  // --- Resolve filter values from the URL ---------------------------------
  const rawType = searchParams.get('type')
  const typeParam: ReportType | undefined =
    forcedType ??
    (rawType === 'lost' || rawType === 'found' ? rawType : undefined)

  const rawCategory = searchParams.get('category') ?? ''
  const rawCategoryName = searchParams.get('categoryName') ?? ''

  // A category given by slug/name needs the DB rows loaded to resolve to
  // a UUID; a raw UUID can be used immediately.
  const categoryPending =
    !categoriesLoaded &&
    (rawCategoryName !== '' ||
      (rawCategory !== '' && !UUID_RE.test(rawCategory)))

  const resolvedCategoryId = useMemo(() => {
    if (rawCategoryName) {
      const byName = categories.find(
        (c) => c.name.toLowerCase() === rawCategoryName.toLowerCase(),
      )
      return byName?.id ?? ''
    }
    if (!rawCategory) return ''
    if (UUID_RE.test(rawCategory)) return rawCategory
    const slugMatch = CATEGORIES.find(
      (c) => c.slug === rawCategory.toLowerCase(),
    )
    const wantedName = slugMatch?.name ?? rawCategory
    const byName = categories.find(
      (c) => c.name.toLowerCase() === wantedName.toLowerCase(),
    )
    return byName?.id ?? ''
  }, [categories, rawCategory, rawCategoryName])

  const rawStatus = searchParams.get('status') ?? ''
  const statusParam = VALID_STATUSES.includes(rawStatus as ReportStatus)
    ? (rawStatus as ReportStatus)
    : undefined
  const rawSort = searchParams.get('sort') ?? 'newest'
  const sortParam: ItemSort = VALID_SORTS.includes(rawSort as ItemSort)
    ? (rawSort as ItemSort)
    : 'newest'

  const values: ItemFilterValues = useMemo(
    () => ({
      q: searchParams.get('q') ?? '',
      category: resolvedCategoryId,
      location: searchParams.get('location') ?? '',
      status: statusParam ?? '',
      from: searchParams.get('from') ?? '',
      to: searchParams.get('to') ?? '',
      sort: sortParam,
    }),
    [searchParams, resolvedCategoryId, statusParam, sortParam],
  )

  // --- Fetch items whenever the resolved filters change --------------------
  const filtersKey = JSON.stringify({
    type: typeParam ?? null,
    categoryId: resolvedCategoryId || null,
    q: values.q,
    location: values.location,
    status: statusParam ?? null,
    from: values.from,
    to: values.to,
    sort: sortParam,
  })

  useEffect(() => {
    if (categoryPending) return
    let active = true
    setLoading(true)
    setError(null)
    const f = JSON.parse(filtersKey) as {
      type: ReportType | null
      categoryId: string | null
      q: string
      location: string
      status: ReportStatus | null
      from: string
      to: string
      sort: ItemSort
    }
    getItems({
      reportType: f.type ?? undefined,
      categoryId: f.categoryId ?? undefined,
      search: f.q || undefined,
      location: f.location || undefined,
      status: f.status ?? undefined,
      dateFrom: f.from || undefined,
      dateTo: f.to || undefined,
      sort: f.sort,
    })
      .then((rows) => {
        if (!active) return
        setItems(rows)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (!active) return
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load items. Please try again.',
        )
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filtersKey, categoryPending, reloadKey])

  // --- URL param updates ----------------------------------------------------
  const updateParams = (patch: Partial<ItemFilterValues>) => {
    const next = new URLSearchParams(searchParams)
    const apply = (key: string, value: string | undefined) => {
      if (value === undefined) return
      if (value === '') next.delete(key)
      else next.set(key, value)
    }
    if (patch.q !== undefined) apply('q', patch.q)
    if (patch.category !== undefined) {
      apply('category', patch.category)
      next.delete('categoryName')
    }
    if (patch.location !== undefined) apply('location', patch.location)
    if (patch.status !== undefined) apply('status', patch.status)
    if (patch.from !== undefined) apply('from', patch.from)
    if (patch.to !== undefined) apply('to', patch.to)
    if (patch.sort !== undefined) {
      if (patch.sort === 'newest') next.delete('sort')
      else apply('sort', patch.sort)
    }
    setSearchParams(next, { replace: true })
  }

  const setTypeTab = (t: ReportType | null) => {
    const next = new URLSearchParams(searchParams)
    if (t === null) next.delete('type')
    else next.set('type', t)
    setSearchParams(next)
  }

  const clearFilters = () => {
    const next = new URLSearchParams()
    if (forcedType) {
      // keep nothing — forcedType comes from the page, not the URL
    } else if (typeParam) {
      next.set('type', typeParam)
    }
    setSearchParams(next, { replace: true })
  }

  const title = forcedType
    ? forcedType === 'lost'
      ? 'Lost Items'
      : 'Found Items'
    : 'Browse Items'
  const subtitle = forcedType
    ? forcedType === 'lost'
      ? 'Reports from people who have lost a belonging. If you found one of these, its owner is looking for it here.'
      : 'Items that someone found and is keeping safe. Think one of them is yours? Open it to see how claiming works.'
    : 'Every active lost and found report, live from the ReFind database. Search and filter to find a match.'

  const tabs: { key: ReportType | null; label: string }[] = [
    { key: null, label: 'All Items' },
    { key: 'lost', label: 'Lost' },
    { key: 'found', label: 'Found' },
  ]

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-start gap-3">
        <span className="mt-1 hidden h-11 w-11 items-center justify-center rounded-full bg-teal/10 sm:flex">
          <LayoutGrid className="h-5 w-5 text-teal" />
        </span>
        <div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-text/80 sm:text-base">
            {subtitle}
          </p>
        </div>
      </div>

      {!forcedType && (
        <div className="mb-5 inline-flex rounded-xl border border-navy/15 dark:border-white/10 bg-white dark:bg-slate-900 p-1">
          {tabs.map((tab) => {
            const isActive = (typeParam ?? null) === tab.key
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => setTypeTab(tab.key)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-navy text-white'
                    : 'text-slate-text hover:bg-navy/5 dark:hover:bg-white/5 hover:text-navy dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      )}

      <ItemFilters
        values={values}
        categories={categories}
        onChange={updateParams}
        onClear={clearFilters}
      />

      <div className="mt-6">
        <ErrorBanner message={error} />
        {error && (
          <Button
            variant="outline"
            onClick={() => setReloadKey((k) => k + 1)}
            className="mb-4"
          >
            Retry
          </Button>
        )}

        {loading || categoryPending ? (
          <Spinner label="Loading items from the database…" />
        ) : items.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No items match your search"
            message="Nothing in the database matches these filters right now. Try a different keyword, or clear the filters to see every report."
          >
            <Button variant="primary" onClick={clearFilters}>
              Clear filters
            </Button>
          </EmptyState>
        ) : (
          <>
            <p className="mb-4 text-sm text-slate-text/75">
              {items.length} {items.length === 1 ? 'item' : 'items'} found
            </p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
