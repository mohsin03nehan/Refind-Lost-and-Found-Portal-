import type { LucideIcon } from 'lucide-react'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import type { ReactNode } from 'react'

interface AuthCardProps {
  title: string
  subtitle: string
  icon: LucideIcon
  children: ReactNode
}

/** Centered card shell shared by all auth pages (login / signup / reset). */
export function AuthCard({ title, subtitle, icon: Icon, children }: AuthCardProps) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 p-6 shadow-sm sm:p-8">
        <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-teal/10">
          <Icon className="h-5 w-5 text-teal" />
        </span>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mt-1.5 text-sm text-slate-text/75">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}

export const inputClass = (hasError: boolean) =>
  `w-full rounded-xl border bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-text outline-none transition-colors placeholder:text-slate-text/40 focus:ring-2 ${
    hasError
      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
      : 'border-navy/20 dark:border-white/15 focus:border-teal focus:ring-teal/20'
  }`

export const labelClass = 'mb-1.5 block text-sm font-medium text-navy dark:text-slate-100'

export function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{message}</p>
}

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  )
}

export function SuccessBanner({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-success-dark/25 bg-success-light px-3.5 py-3 text-sm text-success-dark">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  )
}
