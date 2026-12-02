import {
  ArrowLeft,
  CalendarDays,
  FileSearch,
  HandHeart,
  ImageOff,
  MapPin,
  ShieldCheck,
  Tag,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ErrorBanner, SuccessBanner } from '../../components/auth/AuthCard'
import { ClaimForm } from '../../components/claims/ClaimForm'
import { ReportTypeBadge } from '../../components/items/ItemCard'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import {
  ClaimStatusBadge,
  ReportStatusBadge,
} from '../../components/ui/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import {
  formatDateTime,
  formatItemDate,
  formatMonthYear,
} from '../../lib/format'
import {
  getMyClaimForItem,
  type ClaimRecord,
} from '../../services/claimService'
import {
  getItemById,
  type ItemWithReporter,
} from '../../services/itemService'
import type { ClaimStatus } from '../../types/database'

/** What the claimant sees for each claim status (claims: admin-only, D5). */
const CLAIM_GUIDANCE: Record<ClaimStatus, string> = {
  pending:
    'Your claim is waiting for review. Only an admin can approve or reject claims — you will be notified when there is a decision.',
  approved:
    'An admin approved your claim. Coordinate the handover to collect your item, and the report can then be marked returned.',
  rejected:
    'An admin reviewed your proof and rejected this claim. If you have stronger proof of ownership, you can submit a new claim below.',
  completed: 'This claim has been completed — the recovery process is finished.',
}

interface DetailsLocationState {
  message?: string
}

function initialsOf(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || '?'
  )
}

/**
 * Item Details (Module 7) — one public report with publicly safe
 * reporter info. Private identifying details are NEVER fetched or
 * shown on this page.
 */
export function ItemDetails() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const { user } = useAuth()
  const state = (location.state ?? {}) as DetailsLocationState

  const [item, setItem] = useState<ItemWithReporter | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // My existing claim on this item (Phase 5) — drives the claim box.
  const [myClaim, setMyClaim] = useState<ClaimRecord | null>(null)
  const [claimLoading, setClaimLoading] = useState(false)
  const [claimFormOpen, setClaimFormOpen] = useState(false)

  useEffect(() => {
    if (!id) return
    let active = true
    setLoading(true)
    setError(null)
    setNotFound(false)
    getItemById(id)
      .then((row) => {
        if (!active) return
        if (!row) setNotFound(true)
        else setItem(row)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (!active) return
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load this item. Please try again.',
        )
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  // If I am a signed-in non-owner looking at a found item, check whether
  // I already claimed it so the box below shows my claim status instead
  // of a fresh form.
  useEffect(() => {
    if (!user || !item || user.id === item.user_id || item.report_type !== 'found') {
      return
    }
    let active = true
    setClaimLoading(true)
    getMyClaimForItem(user.id, item.id)
      .then((claim) => {
        if (!active) return
        setMyClaim(claim)
        setClaimLoading(false)
      })
      .catch(() => {
        if (active) setClaimLoading(false)
      })
    return () => {
      active = false
    }
  }, [user, item])

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
        <Spinner label="Loading item details…" />
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
        <EmptyState
          icon={FileSearch}
          title="Item not found"
          message="This report does not exist, or it is no longer public (it may have been resolved or removed by an administrator)."
        >
          <ButtonLink to="/browse" variant="primary">
            Browse all items
          </ButtonLink>
        </EmptyState>
      </div>
    )
  }

  if (error || !item) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
        <ErrorBanner message={error ?? 'Could not load this item.'} />
        <ButtonLink to="/browse" variant="outline">
          Back to Browse Items
        </ButtonLink>
      </div>
    )
  }

  const isOwner = !!user && user.id === item.user_id
  const isLost = item.report_type === 'lost'
  const dateLabel = isLost ? 'Date lost' : 'Date found'

  const details: { label: string; value: string }[] = [
    { label: 'Category', value: item.categories?.name ?? '—' },
    { label: 'Report type', value: isLost ? 'Lost item' : 'Found item' },
    { label: dateLabel, value: formatItemDate(item.item_date) },
    { label: 'Location', value: item.location },
    { label: 'Reported on', value: formatDateTime(item.created_at) },
  ]

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <Link
        to="/browse"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-dark dark:text-teal hover:text-teal"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Browse Items
      </Link>

      <SuccessBanner message={state.message ?? null} />

      <div className="overflow-hidden rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 shadow-sm">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title}
            className="h-64 w-full object-cover sm:h-80"
          />
        ) : (
          <div className="flex h-48 w-full items-center justify-center bg-navy/5 dark:bg-white/5 sm:h-56">
            <span className="flex flex-col items-center gap-2 text-slate-text/40">
              <ImageOff className="h-10 w-10" />
              <span className="text-sm font-medium">No photo provided</span>
            </span>
          </div>
        )}

        <div className="p-6 sm:p-8">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <ReportTypeBadge type={item.report_type} />
            <ReportStatusBadge status={item.status} />
            {item.categories?.name && (
              <span className="inline-flex items-center gap-1 text-sm font-medium text-slate-text/70">
                <Tag className="h-3.5 w-3.5" />
                {item.categories.name}
              </span>
            )}
          </div>

          <h1 className="text-2xl font-bold sm:text-3xl">{item.title}</h1>

          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-text/90 sm:text-base">
            {item.description}
          </p>

          <dl className="mt-7 grid gap-4 rounded-2xl bg-offwhite p-5 sm:grid-cols-2">
            {details.map((d) => (
              <div key={d.label}>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-text/55">
                  {d.label}
                </dt>
                <dd className="mt-1 text-sm font-medium text-navy dark:text-slate-100">
                  {d.value}
                </dd>
              </div>
            ))}
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-text/55">
                Status
              </dt>
              <dd className="mt-1">
                <ReportStatusBadge status={item.status} />
              </dd>
            </div>
          </dl>

          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-text/65">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {item.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" />
              {dateLabel}: {formatItemDate(item.item_date)}
            </span>
          </p>

          {/* Reporter — public-safe info only (name + avatar + join date) */}
          {item.reporter && (
            <div className="mt-7 flex items-center gap-3.5 rounded-2xl border border-navy/10 dark:border-white/10 p-4">
              {item.reporter.avatar_url ? (
                <img
                  src={item.reporter.avatar_url}
                  alt={item.reporter.full_name}
                  className="h-12 w-12 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">
                  {initialsOf(item.reporter.full_name)}
                </span>
              )}
              <div>
                <p className="text-sm font-semibold text-navy dark:text-slate-100">
                  {item.reporter.full_name}
                </p>
                <p className="text-xs text-slate-text/65">
                  Reported this item · Member since{' '}
                  {formatMonthYear(item.reporter.created_at)}
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          {isOwner ? (
            <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-teal/10 p-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-sm font-medium text-navy dark:text-slate-100">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-dark dark:text-teal" />
                This is your report. You can change its status or delete it
                from My Reports.
              </p>
              <ButtonLink to="/my-reports" variant="primary" className="shrink-0">
                Manage in My Reports
              </ButtonLink>
            </div>
          ) : !isLost && item.status === 'active' ? (
            user ? (
              <div className="mt-6 rounded-2xl bg-amber/10 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="flex items-center gap-2 text-sm font-semibold text-navy dark:text-slate-100">
                    <HandHeart className="h-4 w-4 shrink-0 text-amber-600" />
                    Think this item is yours?
                  </p>
                  {myClaim && <ClaimStatusBadge status={myClaim.status} />}
                </div>

                {claimLoading ? (
                  <p className="mt-2 text-sm text-slate-text/75">
                    Checking your claims for this item…
                  </p>
                ) : myClaim ? (
                  <>
                    <p className="mt-1.5 text-sm leading-6 text-slate-text/85">
                      {CLAIM_GUIDANCE[myClaim.status]}
                    </p>
                    <p className="mt-1 text-xs text-slate-text/65">
                      Claim submitted {formatDateTime(myClaim.created_at)} ·
                      Track it any time in{' '}
                      <Link
                        to="/my-claims"
                        className="font-semibold text-teal-dark dark:text-teal hover:text-teal"
                      >
                        My Claims
                      </Link>
                      .
                    </p>
                    {myClaim.status === 'rejected' &&
                      (claimFormOpen ? (
                        <div className="mt-4 rounded-xl bg-white/70 p-4 dark:bg-slate-900/70">
                          <ClaimForm
                            itemId={item.id}
                            onSuccess={(claim) => {
                              setMyClaim(claim)
                              setClaimFormOpen(false)
                            }}
                          />
                        </div>
                      ) : (
                        <Button
                          variant="amber"
                          className="mt-3"
                          onClick={() => setClaimFormOpen(true)}
                        >
                          Submit a new claim
                        </Button>
                      ))}
                  </>
                ) : claimFormOpen ? (
                  <div className="mt-3">
                    <ClaimForm
                      itemId={item.id}
                      onSuccess={(claim) => {
                        setMyClaim(claim)
                        setClaimFormOpen(false)
                      }}
                    />
                  </div>
                ) : (
                  <>
                    <p className="mt-1.5 text-sm leading-6 text-slate-text/85">
                      Submit a claim with private proof of ownership. An
                      admin reviews every claim — the person who found this
                      item can see your claim but cannot approve or reject
                      it.
                    </p>
                    <Button
                      variant="amber"
                      className="mt-3"
                      onClick={() => setClaimFormOpen(true)}
                    >
                      <HandHeart className="h-4 w-4" />
                      Submit a Claim
                    </Button>
                  </>
                )}
              </div>
            ) : (
              <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-amber/10 p-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-start gap-2 text-sm font-medium text-navy dark:text-slate-100">
                  <HandHeart className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  Think this item is yours? Log in to submit a claim with
                  your private proof of ownership.
                </p>
                <Link
                  to="/login"
                  state={{ from: location }}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-navy px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-light"
                >
                  Log in to claim
                </Link>
              </div>
            )
          ) : isLost && !isOwner ? (
            <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-teal/10 p-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-sm font-medium text-navy dark:text-slate-100">
                <HandHeart className="mt-0.5 h-4 w-4 shrink-0 text-teal-dark dark:text-teal" />
                Have you found this item? Report it as found so the owner
                can spot the match.
              </p>
              <ButtonLink to="/report-found" variant="accent" className="shrink-0">
                Report a Found Item
              </ButtonLink>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
