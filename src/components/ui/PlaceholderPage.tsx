import type { LucideIcon } from 'lucide-react'
import { Clock3 } from 'lucide-react'

interface PlaceholderPageProps {
  title: string
  description: string
  /** Phase in which the full feature is built, e.g. "Phase 4". */
  phase: string
  icon?: LucideIcon
}

/**
 * Honest placeholder for a page that arrives in a later phase.
 * No fake forms, no dummy data — just the page's purpose and timing.
 */
export function PlaceholderPage({
  title,
  description,
  phase,
  icon: Icon = Clock3,
}: PlaceholderPageProps) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-navy/10 bg-white p-8 shadow-sm">
        <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-teal/10">
          <Icon className="h-5 w-5 text-teal" />
        </span>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-slate-text/85 sm:text-base">
          {description}
        </p>
        <p className="mt-5 inline-flex items-center rounded-full bg-amber/15 px-3 py-1 text-xs font-semibold text-amber-600">
          Coming in {phase}
        </p>
        <p className="mt-4 text-xs text-slate-text/60">
          This page is a placeholder in Phase 1 (project setup). Its full,
          working version — connected to Supabase — is built in {phase}.
        </p>
      </div>
    </div>
  )
}
