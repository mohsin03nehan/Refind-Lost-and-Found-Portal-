import {
  Bell,
  ChevronDown,
  ChevronUp,
  ImageOff,
  Lock,
  ShieldCheck,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ConfirmAction } from '../../components/admin/ConfirmAction'
import { ErrorBanner, SuccessBanner } from '../../components/auth/AuthCard'
import { ReportTypeBadge } from '../../components/items/ItemCard'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import {
  ClaimStatusBadge,
  ReportStatusBadge,
} from '../../components/ui/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import { formatDateTime } from '../../lib/format'
import {
  getAllClaims,
  reviewClaim,
  type AdminClaim,
  type ClaimDecision,
} from '../../services/adminService'
import type { ClaimStatus } from '../../types/database'

type TabKey = 'pending' | 'all' | ClaimStatus

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'pending', label: 'Pending' },
  { key: 'all', label: 'All' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'completed', label: 'Completed' },
]

const tabClass = (active: boolean) =>
  `rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
    active
      ? 'bg-navy text-white'
      : 'border border-navy/20 dark:border-white/15 bg-white dark:bg-slate-900 text-navy dark:text-slate-100 hover:border-navy dark:hover:border-slate-100 hover:bg-navy/5 dark:hover:bg-white/5'
  }`

/**
 * Manage Claims (Module 11) — the admin claim desk. Claims are operated
 * by an ADMIN ONLY (decision D5): this page is the one place in the app
 * where a claim's status can change, and RLS (migration 003) refuses
 * claim updates from every non-admin account anyway.
 *
 * The claimant's private verification details are shown ONLY inside
 * each card's expandable "Review details" section on this page — they
 * are never rendered anywhere else in the app.
 */
export function ManageClaims() {
  const { user } = useAuth()

  const [claims, setClaims] = useState<AdminClaim[]>([])
  const [tab, setTab] = useState<TabKey>('pending')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setClaims(await getAllClaims())
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load the claims. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load, reloadKey])

  const counts = useMemo(() => {
    const map = new Map<TabKey, number>()
    map.set('all', claims.length)
    for (const status of [
      'pending',
      'approved',
      'rejected',
      'completed',
    ] as ClaimStatus[]) {
      map.set(status, claims.filter((c) => c.status === status).length)
    }
    return map
  }, [claims])

  const visibleClaims = useMemo(
    () => (tab === 'all' ? claims : claims.filter((c) => c.status === tab)),
    [claims, tab],
  )

  const decide = async (claim: AdminClaim, decision: ClaimDecision) => {
    if (!user) return
    setBusyId(claim.id)
    setError(null)
    setSuccess(null)
    try {
      await reviewClaim(claim.id, user.id, decision)
      const itemTitle = claim.item?.title ?? 'the item'
      setSuccess(
        decision === 'approved'
          ? `Claim approved — "${itemTitle}" is now marked as Claimed.`
          : decision === 'rejected'
            ? `Claim rejected — "${itemTitle}" stays active and claimable.`
            : `Claim completed — "${itemTitle}" is now marked as Returned.`,
      )
      // Reload so claim + item statuses and reviewer stamps are the
      // real database state, not a local guess.
      await load()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save the claim decision. Please try again.',
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-2.5 text-2xl font-bold sm:text-3xl">
        <ShieldCheck className="h-7 w-7 text-teal-dark dark:text-teal" />
        Manage Claims
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-text/85 sm:text-base">
        Review every claim submitted on ReFind. Read the claimant's
        private proof of ownership, then approve, reject or complete the
        claim — only admins can do this; finders and claimants can view
        status but never change it.
      </p>
      <p className="mt-3 flex items-start gap-2 rounded-xl bg-navy/5 dark:bg-white/5 px-3.5 py-3 text-xs leading-5 text-slate-text/85">
        <Bell className="mt-0.5 h-4 w-4 shrink-0 text-navy dark:text-slate-100" />
        <span>
          Claimants and finders are notified automatically on every
          decision — the database sends the notifications, so a decision
          can never be saved without informing them.
        </span>
      </p>

      <div className="mt-6">
        <ErrorBanner message={error} />
        <SuccessBanner message={success} />
        {error && (
          <Button
            variant="outline"
            onClick={() => setReloadKey((k) => k + 1)}
            className="mb-4"
          >
            Reload claims
          </Button>
        )}

        {/* ------------------------------------------------------ Status tabs */}
        <div className="mb-5 flex flex-wrap gap-2">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={tabClass(tab === key)}
            >
              {label}
              <span className="ml-1.5 text-xs opacity-75">
                ({counts.get(key) ?? 0})
              </span>
            </button>
          ))}
        </div>

        {loading ? (
          <Spinner label="Loading claims…" />
        ) : visibleClaims.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title={
              tab === 'pending'
                ? 'No claims waiting for review'
                : 'No claims in this list'
            }
            message={
              tab === 'pending'
                ? 'New claims on found items will appear here for your decision.'
                : 'Claims with this status will appear here once an admin has reviewed them.'
            }
          />
        ) : (
          <ul className="space-y-4">
            {visibleClaims.map((claim) => {
              const expanded = expandedId === claim.id
              const busy = busyId === claim.id
              return (
                <li
                  key={claim.id}
                  className="rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 p-4 shadow-sm sm:p-5"
                >
                  <div className="flex gap-4">
                    {claim.item?.image_url ? (
                      <img
                        src={claim.item.image_url}
                        alt={claim.item.title}
                        className="hidden h-20 w-20 shrink-0 rounded-xl object-cover sm:block"
                      />
                    ) : (
                      <span className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-navy/5 dark:bg-white/5 text-slate-text/40 sm:flex">
                        <ImageOff className="h-7 w-7" />
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {claim.item && (
                          <ReportTypeBadge type={claim.item.report_type} />
                        )}
                        <ClaimStatusBadge status={claim.status} />
                        {claim.item && (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-text/65">
                            Item:
                            <ReportStatusBadge status={claim.item.status} />
                          </span>
                        )}
                      </div>

                      {claim.item ? (
                        <Link
                          to={`/items/${claim.item.id}`}
                          className="mt-1.5 block truncate text-base font-semibold text-navy dark:text-slate-100 hover:text-teal-dark dark:hover:text-teal"
                        >
                          {claim.item.title}
                        </Link>
                      ) : (
                        <p className="mt-1.5 text-base font-semibold text-navy dark:text-slate-100">
                          Item no longer available
                        </p>
                      )}

                      <p className="mt-1.5 text-sm leading-6 text-slate-text/85">
                        <span className="font-medium text-navy dark:text-slate-100">Reason:</span>{' '}
                        {claim.reason}
                      </p>

                      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-text/65">
                        <span>
                          Claimed by{' '}
                          <span className="font-medium text-navy dark:text-slate-100">
                            {claim.claimant?.full_name ?? 'a ReFind user'}
                          </span>
                          {claim.claimant?.email && (
                            <> · {claim.claimant.email}</>
                          )}
                        </span>
                        <span>
                          Finder (reporter):{' '}
                          <span className="font-medium text-navy dark:text-slate-100">
                            {claim.reporter?.full_name ?? 'a ReFind user'}
                          </span>
                        </span>
                        <span>
                          Submitted {formatDateTime(claim.created_at)}
                        </span>
                      </p>

                      {/* ------------------------------ Review details toggle */}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(expanded ? null : claim.id)
                        }
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-navy/25 dark:border-white/25 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-navy dark:text-slate-100 transition-colors hover:border-navy dark:hover:border-slate-100 hover:bg-navy/5 dark:hover:bg-white/5"
                        aria-expanded={expanded}
                      >
                        <Lock className="h-3.5 w-3.5" />
                        {expanded ? 'Hide review details' : 'Review details'}
                        {expanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>

                      {expanded && (
                        <div className="mt-3 rounded-xl border border-amber/40 bg-amber/5 px-4 py-3.5">
                          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-600">
                            <Lock className="h-3.5 w-3.5" />
                            Private verification details — admin only
                          </p>
                          <p className="mt-1 text-xs leading-5 text-slate-text/75">
                            The claimant's secret proof of ownership. Never
                            share this publicly and never show it to other
                            users.
                          </p>
                          {/* The ONLY place in the app where private
                              verification details are rendered. */}
                          <p className="mt-2.5 whitespace-pre-wrap rounded-lg bg-white px-3.5 py-3 text-sm leading-6 text-slate-text dark:bg-slate-800">
                            {claim.private_verification_details}
                          </p>

                          {claim.reviewed_at && (
                            <p className="mt-3 text-xs text-slate-text/70">
                              Reviewed by{' '}
                              <span className="font-medium text-navy dark:text-slate-100">
                                {claim.reviewer?.full_name ??
                                  'an administrator'}
                              </span>{' '}
                              on {formatDateTime(claim.reviewed_at)} · Status:{' '}
                              {claim.status}
                            </p>
                          )}
                        </div>
                      )}

                      {/* -------------------------------------- Decision actions */}
                      {claim.status === 'pending' && (
                        <div className="mt-3.5 flex flex-wrap items-start gap-1.5">
                          <ConfirmAction
                            label="Approve claim"
                            confirmLabel="Yes, approve"
                            confirmHint="Approving marks the item as Claimed. The claimant and the finder are notified."
                            tone="teal"
                            disabled={busy}
                            onConfirm={() => decide(claim, 'approved')}
                          />
                          <ConfirmAction
                            label="Reject claim"
                            confirmLabel="Yes, reject"
                            confirmHint="Rejecting keeps the item active so its real owner can still claim it. The claimant is notified."
                            tone="danger"
                            disabled={busy}
                            onConfirm={() => decide(claim, 'rejected')}
                          />
                        </div>
                      )}

                      {claim.status === 'approved' && (
                        <div className="mt-3.5 flex flex-wrap items-start gap-1.5">
                          <ConfirmAction
                            label="Mark completed (item handed over)"
                            confirmLabel="Yes, mark completed"
                            confirmHint="Complete this only after the item has actually been handed over: the claim becomes Completed and the item becomes Returned."
                            tone="navy"
                            disabled={busy}
                            onConfirm={() => decide(claim, 'completed')}
                          />
                        </div>
                      )}

                      {(claim.status === 'completed' ||
                        claim.status === 'rejected') &&
                        claim.reviewed_at && (
                          <p className="mt-3 text-xs text-slate-text/65">
                            Decided by{' '}
                            {claim.reviewer?.full_name ?? 'an administrator'}{' '}
                            on {formatDateTime(claim.reviewed_at)}. No
                            further action is available for this claim.
                          </p>
                        )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
