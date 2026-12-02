import type { LucideIcon } from 'lucide-react'

interface StatCardProps {
  icon: LucideIcon
  label: string
  value: number
  /** Tailwind classes for the icon chip, e.g. "bg-teal/10 text-teal-dark dark:text-teal". */
  chipClass?: string
}

/** One real, database-counted statistic on the user dashboard. */
export function StatCard({
  icon: Icon,
  label,
  value,
  chipClass = 'bg-navy/5 dark:bg-white/5 text-navy dark:text-slate-100',
}: StatCardProps) {
  return (
    <div className="flex items-center gap-3.5 rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 p-4 shadow-sm sm:p-5">
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${chipClass}`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-2xl font-bold leading-7 text-navy dark:text-slate-100">
          {value}
        </span>
        <span className="block truncate text-xs font-medium text-slate-text/70">
          {label}
        </span>
      </span>
    </div>
  )
}
