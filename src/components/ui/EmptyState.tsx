import type { LucideIcon } from 'lucide-react'
import { Inbox } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  message: string
  children?: ReactNode
}

/** Honest empty state — used instead of fake/sample data everywhere. */
export function EmptyState({ icon: Icon = Inbox, title, message, children }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-navy/20 dark:border-white/15 bg-white dark:bg-slate-900 px-6 py-12 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-teal/10">
        <Icon className="h-6 w-6 text-teal" />
      </span>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-text/75">{message}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  )
}
