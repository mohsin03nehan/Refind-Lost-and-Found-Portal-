import { CalendarDays, ImageOff, MapPin, Tag } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatItemDate } from '../../lib/format'
import type { PublicItemReport } from '../../services/itemService'
import { ReportStatusBadge } from '../ui/StatusBadge'

/** Type badge with distinct colours: amber for Lost, teal for Found. */
export function ReportTypeBadge({ type }: { type: 'lost' | 'found' }) {
  return type === 'lost' ? (
    <span className="inline-flex items-center rounded-full bg-amber/15 px-2.5 py-0.5 text-xs font-semibold text-amber-600">
      Lost
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-teal/10 px-2.5 py-0.5 text-xs font-semibold text-teal-dark dark:text-teal">
      Found
    </span>
  )
}

/** Card for one public item report. The whole card links to the details page. */
export function ItemCard({ item }: { item: PublicItemReport }) {
  return (
    <Link
      to={`/items/${item.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 shadow-sm transition-shadow hover:shadow-md"
    >
      {item.image_url ? (
        <img
          src={item.image_url}
          alt={item.title}
          className="h-44 w-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="flex h-44 w-full items-center justify-center bg-navy/5 dark:bg-white/5">
          <span className="flex flex-col items-center gap-2 text-slate-text/40">
            <ImageOff className="h-8 w-8" />
            <span className="text-xs font-medium">No photo</span>
          </span>
        </div>
      )}

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
          <ReportTypeBadge type={item.report_type} />
          <ReportStatusBadge status={item.status} />
          {item.categories?.name && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-text/70">
              <Tag className="h-3 w-3" />
              {item.categories.name}
            </span>
          )}
        </div>

        <h3 className="line-clamp-2 text-base font-semibold leading-snug text-navy dark:text-slate-100 group-hover:text-teal-dark dark:group-hover:text-teal">
          {item.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-slate-text/75">
          {item.description}
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-3 text-xs text-slate-text/70">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {item.location}
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5" />
            {item.report_type === 'lost' ? 'Lost on ' : 'Found on '}
            {formatItemDate(item.item_date)}
          </span>
        </div>
      </div>
    </Link>
  )
}
