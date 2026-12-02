import { useState, type ReactNode } from 'react'

type Tone = 'navy' | 'teal' | 'amber' | 'danger' | 'outline'

const toneClasses: Record<Tone, string> = {
  navy: 'bg-navy text-white hover:bg-navy-light',
  teal: 'bg-teal text-white hover:bg-teal-dark',
  amber: 'bg-amber text-navy-dark hover:bg-amber/90',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  outline:
    'border border-navy/25 dark:border-white/25 bg-white dark:bg-slate-900 text-navy dark:text-slate-100 hover:border-navy dark:hover:border-slate-100 hover:bg-navy/5 dark:hover:bg-white/5',
}

const base =
  'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60'

interface ConfirmActionProps {
  /** Label of the initial button, e.g. "Suspend". */
  label: ReactNode
  /** Label of the confirm button shown in the second step. */
  confirmLabel?: string
  /** Optional warning/explanation shown while confirming. */
  confirmHint?: string
  tone?: Tone
  disabled?: boolean
  className?: string
  /**
   * Runs when the admin confirms. May be async — the control stays in
   * its busy state until it settles. Errors are the caller's job to
   * surface (e.g. in a page banner); this component always resets.
   */
  onConfirm: () => void | Promise<void>
}

/**
 * Two-step confirm used for every consequential admin action (role
 * change, suspend, report delete, claim decision): the button first
 * turns into an inline "Are you sure? [Confirm] [Cancel]" group, so an
 * admin can never fire a destructive action with a single stray click.
 */
export function ConfirmAction({
  label,
  confirmLabel = 'Confirm',
  confirmHint,
  tone = 'navy',
  disabled = false,
  className = '',
  onConfirm,
}: ConfirmActionProps) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  const handleConfirm = async () => {
    setBusy(true)
    try {
      await onConfirm()
    } catch {
      // The caller surfaces the error (e.g. a page banner); this
      // control just resets so the admin can read it and retry.
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => setConfirming(true)}
        className={`${base} ${toneClasses[tone]} ${className}`}
      >
        {label}
      </button>
    )
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {confirmHint && (
        <span
          className={`w-full text-xs leading-5 ${
            tone === 'danger' ? 'text-red-700' : 'text-slate-text/75'
          }`}
        >
          {confirmHint}
        </span>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleConfirm()}
        className={`${base} ${toneClasses[tone]}`}
      >
        {busy ? 'Working…' : confirmLabel}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => setConfirming(false)}
        className={`${base} ${toneClasses.outline}`}
      >
        Cancel
      </button>
    </span>
  )
}
