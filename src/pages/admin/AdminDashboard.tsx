import {
  Activity,
  Ban,
  ClipboardList,
  FileSearch,
  HandHeart,
  Hourglass,
  LayoutDashboard,
  PackageCheck,
  ShieldCheck,
  UsersRound,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBanner } from '../../components/auth/AuthCard'
import { ReportTypeBadge } from '../../components/items/ItemCard'
import { StatCard } from '../../components/dashboard/StatCard'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import {
  ClaimStatusBadge,
  ReportStatusBadge,
} from '../../components/ui/StatusBadge'
import { formatDateTime } from '../../lib/format'
import {
  getAdminStats,
  getAllClaims,
  getAllReports,
  getAllUsers,
  type AdminClaim,
  type AdminReport,
  type AdminStats,
  type AdminUser,
} from '../../services/adminService'

function SectionHeader({
  icon: Icon,
  title,
  linkTo,
  linkLabel,
}: {
  icon: typeof ShieldCheck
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
 * Admin Dashboard (Module 11) — platform overview counted live from
 * Supabase: users, reports by type and status, pending claims and
 * completed recoveries, plus the queues an admin works from (pending
 * claims, latest reports, newest users). Access is enforced twice:
 * AdminRoute in the frontend and admin RLS policies in the database.
 */
export function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [pendingClaims, setPendingClaims] = useState<AdminClaim[]>([])
  const [latestReports, setLatestReports] = useState<AdminReport[]>([])
  const [newestUsers, setNewestUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [s, claims, reports, users] = await Promise.all([
        getAdminStats(),
        getAllClaims('pending'),
        getAllReports(),
        getAllUsers(),
      ])
      setStats(s)
      setPendingClaims(claims.slice(0, 5))
      setLatestReports(reports.slice(0, 5))
      setNewestUsers(users.slice(0, 5))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load the admin dashboard. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load, reloadKey])

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-2.5 text-2xl font-bold sm:text-3xl">
        <LayoutDashboard className="h-7 w-7 text-teal-dark dark:text-teal" />
        Admin Dashboard
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-text/85 sm:text-base">
        Platform overview for ReFind administrators. Every number below is
        a live count from the database — claims are decided by admins
        only, and every moderation action is enforced by Row Level
        Security, not just hidden in the UI.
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
          <Spinner label="Loading platform overview…" />
        ) : (
          <>
            {/* ---------------------------------------------------- Stats */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <StatCard
                icon={UsersRound}
                label="Total users"
                value={stats?.totalUsers ?? 0}
                chipClass="bg-navy/5 dark:bg-white/5 text-navy dark:text-slate-100"
              />
              <StatCard
                icon={ClipboardList}
                label="Total reports"
                value={stats?.totalReports ?? 0}
                chipClass="bg-navy/5 dark:bg-white/5 text-navy dark:text-slate-100"
              />
              <StatCard
                icon={FileSearch}
                label="Lost reports"
                value={stats?.lostReports ?? 0}
                chipClass="bg-amber/15 text-amber-600"
              />
              <StatCard
                icon={HandHeart}
                label="Found reports"
                value={stats?.foundReports ?? 0}
                chipClass="bg-teal/10 text-teal-dark dark:text-teal"
              />
              <StatCard
                icon={Activity}
                label="Active reports"
                value={stats?.activeReports ?? 0}
                chipClass="bg-navy/5 dark:bg-white/5 text-navy dark:text-slate-100"
              />
              <StatCard
                icon={Hourglass}
                label="Pending claims"
                value={stats?.pendingClaims ?? 0}
                chipClass="bg-amber/15 text-amber-600"
              />
              <StatCard
                icon={PackageCheck}
                label="Recoveries (returned)"
                value={stats?.returnedReports ?? 0}
                chipClass="bg-success-light text-success-dark"
              />
              <StatCard
                icon={Ban}
                label="Suspended users"
                value={stats?.suspendedUsers ?? 0}
                chipClass="bg-red-100 text-red-700"
              />
            </div>

            {/* ---------------------------------------------------- Pending claims */}
            <section className="mt-10">
              <SectionHeader
                icon={ShieldCheck}
                title="Pending claims needing review"
                linkTo="/admin/claims"
                linkLabel="Open the claim desk"
              />
              {pendingClaims.length === 0 ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="No claims waiting for review"
                  message="When a user claims a found item, the claim appears here and in Manage Claims for an admin decision."
                />
              ) : (
                <ul className="space-y-3">
                  {pendingClaims.map((claim) => (
                    <li
                      key={claim.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 px-4 py-3.5 shadow-sm"
                    >
                      {claim.item ? (
                        <Link
                          to="/admin/claims"
                          className="min-w-0 flex-1 truncate text-sm font-semibold text-navy dark:text-slate-100 hover:text-teal-dark dark:hover:text-teal"
                        >
                          {claim.item.title}
                        </Link>
                      ) : (
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-navy dark:text-slate-100">
                          Item no longer available
                        </span>
                      )}
                      <span className="text-xs text-slate-text/65">
                        Claimed by{' '}
                        {claim.claimant?.full_name ?? 'a ReFind user'}
                      </span>
                      <ClaimStatusBadge status={claim.status} />
                      <span className="text-xs text-slate-text/65">
                        {formatDateTime(claim.created_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* ---------------------------------------------------- Latest reports */}
            <section className="mt-10">
              <SectionHeader
                icon={ClipboardList}
                title="Latest reports"
                linkTo="/admin/reports"
                linkLabel="Manage all reports"
              />
              {latestReports.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No reports yet"
                  message="Lost and found reports filed by users will appear here for moderation."
                />
              ) : (
                <ul className="space-y-3">
                  {latestReports.map((report) => (
                    <li
                      key={report.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 px-4 py-3.5 shadow-sm"
                    >
                      <ReportTypeBadge type={report.report_type} />
                      <Link
                        to="/admin/reports"
                        className="min-w-0 flex-1 truncate text-sm font-semibold text-navy dark:text-slate-100 hover:text-teal-dark dark:hover:text-teal"
                      >
                        {report.title}
                      </Link>
                      <span className="hidden text-xs text-slate-text/65 sm:inline">
                        by {report.reporter?.full_name ?? 'a ReFind user'}
                      </span>
                      <ReportStatusBadge status={report.status} />
                      <span className="text-xs text-slate-text/65">
                        {formatDateTime(report.created_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* ---------------------------------------------------- Newest users */}
            <section className="mt-10">
              <SectionHeader
                icon={UsersRound}
                title="Newest users"
                linkTo="/admin/users"
                linkLabel="Manage all users"
              />
              {newestUsers.length === 0 ? (
                <EmptyState
                  icon={UsersRound}
                  title="No registered users yet"
                  message="Users who sign up for ReFind will appear here."
                />
              ) : (
                <ul className="space-y-3">
                  {newestUsers.map((userRow) => (
                    <li
                      key={userRow.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 px-4 py-3.5 shadow-sm"
                    >
                      {userRow.avatar_url ? (
                        <img
                          src={userRow.avatar_url}
                          alt=""
                          className="h-8 w-8 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-[11px] font-bold text-white">
                          {initialsOf(userRow.full_name)}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-navy dark:text-slate-100">
                          {userRow.full_name}
                        </span>
                        <span className="block truncate text-xs text-slate-text/65">
                          {userRow.email}
                        </span>
                      </span>
                      {userRow.is_suspended && (
                        <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                          Suspended
                        </span>
                      )}
                      <span className="text-xs text-slate-text/65">
                        Joined {formatDateTime(userRow.created_at)}
                      </span>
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
