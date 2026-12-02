import { HandHeart, Lock } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useAuth } from '../../context/AuthContext'
import { submitClaim, type ClaimRecord } from '../../services/claimService'
import {
  ErrorBanner,
  FieldError,
  inputClass,
  labelClass,
} from '../auth/AuthCard'
import { Button } from '../ui/Button'

interface ClaimFormProps {
  itemId: string
  onSuccess: (claim: ClaimRecord) => void
}

const MIN_LENGTH = 10

/**
 * Claim submission form (Module 8). The private verification details
 * entered here are sent once to the `claims` table and are never shown
 * back in any list UI in this phase — only the admin reads them when
 * reviewing (Phase 6). Claims are decided by an ADMIN ONLY (D5).
 */
export function ClaimForm({ itemId, onSuccess }: ClaimFormProps) {
  const { user } = useAuth()

  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{
    reason?: string
    details?: string
  }>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!user) return

    const errors: { reason?: string; details?: string } = {}
    if (reason.trim().length < MIN_LENGTH) {
      errors.reason =
        'Please explain why you believe this item is yours (at least 10 characters).'
    }
    if (details.trim().length < MIN_LENGTH) {
      errors.details =
        'Please add private proof only the real owner would know (at least 10 characters).'
    }
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    setSubmitError(null)
    try {
      const claim = await submitClaim(user.id, itemId, reason, details)
      onSuccess(claim)
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not submit your claim. Please try again.',
      )
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <ErrorBanner message={submitError} />

      <div>
        <label htmlFor="claim-reason" className={labelClass}>
          Why do you believe this item is yours?
        </label>
        <textarea
          id="claim-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          placeholder="e.g. I lost this wallet near the library last Monday and have been looking for it since."
          className={inputClass(!!fieldErrors.reason)}
        />
        <FieldError message={fieldErrors.reason} />
      </div>

      <div className="mt-4">
        <label htmlFor="claim-proof" className={labelClass}>
          Private proof of ownership
        </label>
        <textarea
          id="claim-proof"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          rows={3}
          placeholder="e.g. A unique mark, a serial number, or the exact contents — something only the real owner would know."
          className={inputClass(!!fieldErrors.details)}
        />
        <FieldError message={fieldErrors.details} />
      </div>

      <p className="mt-3 flex items-start gap-2 rounded-xl bg-navy/5 dark:bg-white/5 px-3.5 py-3 text-xs leading-5 text-slate-text/85">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-navy dark:text-slate-100" />
        <span>
          <strong className="font-semibold text-navy dark:text-slate-100">Private.</strong> Only
          you, the item's reporter (view only) and the admin can see these
          proof details — they are never shown publicly. The admin decides
          every claim; the reporter cannot approve or reject it.
        </span>
      </p>

      <Button
        type="submit"
        variant="amber"
        disabled={submitting}
        className="mt-4"
      >
        <HandHeart className="h-4 w-4" />
        {submitting ? 'Submitting claim…' : 'Submit claim'}
      </Button>
    </form>
  )
}
