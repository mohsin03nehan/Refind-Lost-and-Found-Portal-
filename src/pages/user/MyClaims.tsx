import {
  Eye,
  FileCheck2,
  HandHeart,
  ImageOff,
  Lock,
  ShieldCheck,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBanner } from '../../components/auth/AuthCard'
import { ReportTypeBadge } from '../../components/items/ItemCard'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import { ClaimStatusBadge } from '../../components/ui/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import { formatDateTime } from '../../lib/format'
import {
  getClaimsForMyItems,
  getMyClaims,
  type ClaimOnMyItem,
  type MyClaim,
} from '../../services/claimService'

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

function ItemThumb({
  imageUrl,
  title,
}: {
  imageUrl: string | null
  title: string
}) {
  return imageUrl ? (
    <img
      src={imageUrl}
      alt={title}
      className="hidden h-16 w-16 shrink-0 rounded-xl object-cover sm:block"
    />
  ) : (
    <span className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-navy/5 dark:bg-white/5 text-slate-text/40 sm:flex">
      <ImageOff className="h-6 w-6" />
    </span>
  )
}

/**
 * My Claims (Module 8) — claims I submitted (with live status) and
 * claims other people submitted for MY items. Both are views only:
 * claims are operated by an ADMIN ONLY (decision D5), so there are no
 * approve/reject controls anywhere on this page, and the private
 * verification details are never re-displayed in these lists.
 */
export function MyClaims() {
  const { user } = useAuth()

  const [myClaims, setMyClaims] = useState<MyClaim[]>([])
  const [claimsOnMyItems, setClaimsOnMyItems] = useState<ClaimOnMyItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const load = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError(null)
    try {
      const [mine, onMine] = await Promise.all([
        getMyClaims(user.id),
        getClaimsForMyItems(user.id),
      ])
      setMyClaims(mine)
      setClaimsOnMyItems(onMine)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load your claims. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void load()
  }, [load, reloadKey])

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold sm:text-3xl">My Claims</h1>
      <p className="mt-2 text-sm leading-6 text-slate-text/85 sm:text-base">
        Track claims you have submitted and see claims made for items you
        reported. Every claim is reviewed and decided by an admin — nobody
        here can approve or reject a claim.
      </p>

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

        {loading ? (
          <Spinner label="Loading your claims…" />
        ) : (
          <>
            {/* ------------------------------------------------ Claims I submitted */}
            <h2 className="flex items-center gap-2 text-lg font-semibold text-navy dark:text-slate-100">
              <FileCheck2 className="h-5 w-5 text-teal-dark dark:text-teal" />
              Claims I submitted
              <span className="text-sm font-medium text-slate-text/60">
                ({myClaims.length})
              </span>
            </h2>

            {myClaims.length === 0 ? (
              <div className="mt-3">
                <EmptyState
                  icon={FileCheck2}
                  title="You have not submitted any claims yet"
                  message="When you find one of your lost belongings in the Found Items list, open it and submit a claim with your private proof of ownership."
                >
                  <ButtonLink to="/found" variant="primary">
                    Browse Found Items
                  </ButtonLink>
                </EmptyState>
              </div>
            ) : (
              <ul className="mt-3 space-y-4">
                {myClaims.map((claim) => (
                  <li
                    key={claim.id}
                    className="rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 p-4 shadow-sm sm:p-5"
                  >
                    <div className="flex gap-4">
                      <ItemThumb
                        imageUrl={claim.item?.image_url ?? null}
                        title={claim.item?.title ?? 'Item'}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {claim.item && (
                            <ReportTypeBadge type={claim.item.report_type} />
                          )}
                          <ClaimStatusBadge status={claim.status} />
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
                        <p className="mt-1 line-clamp-3 text-sm leading-6 text-slate-text/85">
                          {claim.reason}
                        </p>
                        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-text/65">
                          <span>
                            Submitted {formatDateTime(claim.created_at)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Lock className="h-3 w-3" />
                            Verification details were submitted privately
                            and are not shown here.
                          </span>
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* ------------------------------------------------ Claims on my items */}
            <h2 className="mt-10 flex items-center gap-2 text-lg font-semibold text-navy dark:text-slate-100">
              <HandHeart className="h-5 w-5 text-amber-600" />
              Claims on my items
              <span className="text-sm font-medium text-slate-text/60">
                ({claimsOnMyItems.length})
              </span>
            </h2>
            <p className="mt-2 flex items-start gap-2 rounded-xl bg-navy/5 dark:bg-white/5 px-3.5 py-3 text-xs leading-5 text-slate-text/85">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy dark:text-slate-100" />
              <span>
                This section is <strong>view only</strong>. Only the admin
                can approve or reject claims — you cannot change a claim's
                status, and neither can the claimant.
              </span>
            </p>

            {claimsOnMyItems.length === 0 ? (
              <div className="mt-3">
                <EmptyState
                  icon={Eye}
                  title="No claims on your items yet"
                  message="If someone claims an item you reported, it will appear here so you can follow its status."
                />
              </div>
            ) : (
              <ul className="mt-3 space-y-4">
                {claimsOnMyItems.map((claim) => (
                  <li
                    key={claim.id}
                    className="rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 p-4 shadow-sm sm:p-5"
                  >
                    <div className="flex gap-4">
                      <ItemThumb
                        imageUrl={claim.item?.image_url ?? null}
                        title={claim.item?.title ?? 'Item'}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {claim.item && (
                            <ReportTypeBadge type={claim.item.report_type} />
                          )}
                          <ClaimStatusBadge status={claim.status} />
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

                        <div className="mt-2.5 flex items-center gap-2.5">
                          {claim.claimant?.avatar_url ? (
                            <img
                              src={claim.claimant.avatar_url}
                              alt=""
                              className="h-7 w-7 rounded-full object-cover"
                            />
                          ) : (
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-[10px] font-bold text-white">
                              {initialsOf(claim.claimant?.full_name ?? '?')}
                            </span>
                          )}
                          <p className="text-sm font-medium text-navy dark:text-slate-100">
                            Claimed by{' '}
                            {claim.claimant?.full_name ?? 'a ReFind user'}
                          </p>
                        </div>

                        <p className="mt-1.5 line-clamp-3 text-sm leading-6 text-slate-text/85">
                          {claim.reason}
                        </p>
                        <p className="mt-2 text-xs text-slate-text/65">
                          Submitted {formatDateTime(claim.created_at)} · An
                          admin will review this claim.
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  )
}
