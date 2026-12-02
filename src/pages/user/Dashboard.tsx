import {
  Activity,
  BadgeCheck,
  Bell,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  FileSearch,
  HandHeart,
  Hourglass,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBanner } from '../../components/auth/AuthCard'
import { StatCard } from '../../components/dashboard/StatCard'
import { ItemCard } from '../../components/items/ItemCard'
import { NotificationItem } from '../../components/notifications/NotificationItem'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { ClaimStatusBadge } from '../../components/ui/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import { formatDateTime } from '../../lib/format'
import {
  getMyClaimCounts,
  getMyClaims,
  type MyClaim,
  type MyClaimCounts,
} from '../../services/claimService'
import {
  getMyReportCounts,
  getMyReports,
  type MyReportCounts,
  type PublicItemReport,
} from '../../services/itemService'
import {
  getNotifications,
  markAsRead as markNotificationRead,
} from '../../services/notificationService'
import type { Notification } from '../../types/database'

function SectionHeader({
  icon: Icon,
  title,
  linkTo,
  linkLabel,
}: {
  icon: typeof Bell
  title: string
  linkTo: string
  linkLabel: string
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-navy dark:text-slate-100">
        <Icon className="h-5 w-5 text-teal-dark dark:text-teal" />
        {title}
      </h2>
      <Link
        to={linkTo}
        className="shrink-0 text-sm font-semibold text-teal-dark dark:text-teal hover:text-teal"
      >
        {linkLabel}
      </Link>
    </div>
  )
}

/**
 * User Dashboard (Module 9) — a personal overview counted live from
 * Supabase: my lost/found/active/resolved reports and my pending and
 * approved claims, plus my latest reports, claims and notifications.
 * No number on this page is typed in — every one is a real query.
 */
export function Dashboard() {
  const { user, profile } = useAuth()

  const [reportCounts, setReportCounts] = useState<MyReportCounts | null>(null)
  const [claimCounts, setClaimCounts] = useState<MyClaimCounts | null>(null)
  const [recentReports, setRecentReports] = useState<PublicItemReport[]>([])
  const [recentClaims, setRecentClaims] = useState<MyClaim[]>([])
  const [recentNotifications, setRecentNotifications] = useState<
    Notification[]
  >([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const load = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError(null)
    try {
      const [rc, cc, reports, claims, notifications] = await Promise.all([
        getMyReportCounts(user.id),
        getMyClaimCounts(user.id),
        getMyReports(user.id),
        getMyClaims(user.id),
        getNotifications(user.id, 5),
      ])
      setReportCounts(rc)
      setClaimCounts(cc)
      setRecentReports(reports.slice(0, 4))
      setRecentClaims(claims.slice(0, 4))
      setRecentNotifications(notifications)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load your dashboard. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void load()
  }, [load, reloadKey])

  const handleNotificationRead = async (notification: Notification) => {
    if (notification.is_read) return
    setRecentNotifications((prev) =>
      prev.map((n) =>
        n.id === notification.id ? { ...n, is_read: true } : n,
      ),
    )
    try {
      await markNotificationRead(notification.id)
    } catch {
      // The badge/list will resync on the next load; never block reading.
    }
  }

  const firstName = profile?.full_name?.trim().split(/\s+/)[0]

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold sm:text-3xl">
        {firstName ? `Welcome back, ${firstName}` : 'Your Dashboard'}
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-text/85 sm:text-base">
        Everything about your ReFind activity — your reports, your claims
        and your latest notifications, counted live from the database.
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
          <Spinner label="Loading your dashboard…" />
        ) : (
          <>
            {/* ------------------------------------------------------ Stats */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              <StatCard
                icon={FileSearch}
                label="Lost reports submitted"
                value={reportCounts?.lost ?? 0}
                chipClass="bg-amber/15 text-amber-600"
              />
              <StatCard
                icon={HandHeart}
                label="Found reports submitted"
                value={reportCounts?.found ?? 0}
                chipClass="bg-teal/10 text-teal-dark dark:text-teal"
              />
              <StatCard
                icon={Activity}
                label="Active reports"
                value={reportCounts?.active ?? 0}
                chipClass="bg-navy/5 dark:bg-white/5 text-navy dark:text-slate-100"
              />
              <StatCard
                icon={CheckCircle2}
                label="Resolved / returned reports"
                value={reportCounts?.resolvedOrReturned ?? 0}
                chipClass="bg-success-light text-success-dark"
              />
              <StatCard
                icon={Hourglass}
                label="Pending claims"
                value={claimCounts?.pending ?? 0}
                chipClass="bg-amber/15 text-amber-600"
              />
              <StatCard
                icon={BadgeCheck}
                label="Approved claims"
                value={claimCounts?.approved ?? 0}
                chipClass="bg-success-light text-success-dark"
              />
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <ButtonLink to="/report-lost" variant="primary">
                Report a Lost Item
              </ButtonLink>
              <ButtonLink to="/report-found" variant="accent">
                Report a Found Item
              </ButtonLink>
            </div>

            {/* ------------------------------------------------------ Recent reports */}
            <section className="mt-10">
              <SectionHeader
                icon={ClipboardList}
                title="My recent reports"
                linkTo="/my-reports"
                linkLabel="View all reports"
              />
              {recentReports.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-navy/20 dark:border-white/15 bg-white dark:bg-slate-900 px-5 py-6 text-sm text-slate-text/75">
                  You have not submitted any reports yet. Report a lost or
                  found item and it will show up here.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {recentReports.map((report) => (
                    <ItemCard key={report.id} item={report} />
                  ))}
                </div>
              )}
            </section>

            {/* ------------------------------------------------------ Recent claims */}
            <section className="mt-10">
              <SectionHeader
                icon={FileCheck2}
                title="My recent claims"
                linkTo="/my-claims"
                linkLabel="View all claims"
              />
              {recentClaims.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-navy/20 dark:border-white/15 bg-white dark:bg-slate-900 px-5 py-6 text-sm text-slate-text/75">
                  You have not submitted any claims yet. Claims you make on
                  found items will appear here with their status.
                </p>
              ) : (
                <ul className="space-y-3">
                  {recentClaims.map((claim) => (
                    <li
                      key={claim.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 px-4 py-3.5 shadow-sm"
                    >
                      {claim.item ? (
                        <Link
                          to={`/items/${claim.item.id}`}
                          className="min-w-0 flex-1 truncate text-sm font-semibold text-navy dark:text-slate-100 hover:text-teal-dark dark:hover:text-teal"
                        >
                          {claim.item.title}
                        </Link>
                      ) : (
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-navy dark:text-slate-100">
                          Item no longer available
                        </span>
                      )}
                      <ClaimStatusBadge status={claim.status} />
                      <span className="text-xs text-slate-text/65">
                        {formatDateTime(claim.created_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* ------------------------------------------------------ Recent notifications */}
            <section className="mt-10">
              <SectionHeader
                icon={Bell}
                title="Recent notifications"
                linkTo="/notifications"
                linkLabel="View all notifications"
              />
              {recentNotifications.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-navy/20 dark:border-white/15 bg-white dark:bg-slate-900 px-5 py-6 text-sm text-slate-text/75">
                  No notifications yet. You will be notified about claims
                  on your items, decisions on your claims, and changes to
                  your reports.
                </p>
              ) : (
                <ul className="space-y-3">
                  {recentNotifications.map((notification) => (
                    <li key={notification.id}>
                      <NotificationItem
                        notification={notification}
                        onMarkRead={(n) => void handleNotificationRead(n)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  )
}
