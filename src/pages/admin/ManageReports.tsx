import {
  Bell,
  CalendarDays,
  ClipboardList,
  ExternalLink,
  ImageOff,
  MapPin,
  Search,
  Tag,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ConfirmAction } from '../../components/admin/ConfirmAction'
import { ErrorBanner, SuccessBanner } from '../../components/auth/AuthCard'
import { ReportTypeBadge } from '../../components/items/ItemCard'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import { ReportStatusBadge } from '../../components/ui/StatusBadge'
import { formatDateTime, formatItemDate } from '../../lib/format'
import {
  deleteReport,
  getAllReports,
  setReportStatus,
  type AdminReport,
} from '../../services/adminService'
import type { ReportStatus, ReportType } from '../../types/database'

const ALL_STATUSES: ReportStatus[] = [
  'active',
  'claimed',
  'resolved',
  'returned',
  'removed',
]

const selectClass =
  'rounded-xl border border-navy/20 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-text outline-none transition-colors focus:border-teal focus:ring-2 focus:ring-teal/20'

const statusButtonClass =
  'inline-flex items-center justify-center rounded-lg border border-navy/25 dark:border-white/25 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-navy dark:text-slate-100 transition-colors hover:border-navy dark:hover:border-slate-100 hover:bg-navy/5 dark:hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60'

/**
 * Manage Reports (Module 11) — moderation over EVERY report, including
 * ones with status 'removed' that the public can no longer see. Admins
 * can move a report to any lifecycle status or delete it outright;
 * RLS (migration 003) grants those powers to admins only, and the
 * status-change trigger (migration 005) notifies the reporter when an
 * admin changes their report.
 */
export function ManageReports() {
  const [reports, setReports] = useState<AdminReport[]>([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'' | ReportType>('')
  const [statusFilter, setStatusFilter] = useState<'' | ReportStatus>('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const rows = await getAllReports({
        reportType: typeFilter || undefined,
        status: statusFilter || undefined,
        search: search.trim() || undefined,
      })
      setReports(rows)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load the reports. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }, [search, typeFilter, statusFilter])

  // Debounce the search box so typing doesn't fire a query per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      void load()
    }, 300)
    return () => clearTimeout(timer)
  }, [load])

  const changeStatus = async (report: AdminReport, status: ReportStatus) => {
    setBusyId(report.id)
    setError(null)
    setSuccess(null)
    try {
      await setReportStatus(report.id, status)
      setReports((prev) =>
        prev.map((r) => (r.id === report.id ? { ...r, status } : r)),
      )
      setSuccess(`"${report.title}" is now ${status}.`)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not change the report status. Please try again.',
      )
    } finally {
      setBusyId(null)
    }
  }

  const removeReport = async (report: AdminReport) => {
    setBusyId(report.id)
    setError(null)
    setSuccess(null)
    try {
      await deleteReport(report.id)
      setReports((prev) => prev.filter((r) => r.id !== report.id))
      setSuccess(`"${report.title}" was permanently deleted.`)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not delete the report. Please try again.',
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-2.5 text-2xl font-bold sm:text-3xl">
        <ClipboardList className="h-7 w-7 text-teal-dark dark:text-teal" />
        Manage Reports
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-text/85 sm:text-base">
        Moderate every lost and found report on ReFind — including
        removed reports, which only admins and their owners can still
        see.
      </p>
      <p className="mt-3 flex items-start gap-2 rounded-xl bg-navy/5 dark:bg-white/5 px-3.5 py-3 text-xs leading-5 text-slate-text/85">
        <Bell className="mt-0.5 h-4 w-4 shrink-0 text-navy dark:text-slate-100" />
        <span>
          Status changes notify the reporter automatically — the database
          sends them a notification whenever an admin changes their
          report's status.
        </span>
      </p>

      <div className="mt-6">
        <ErrorBanner message={error} />
        <SuccessBanner message={success} />
        {error && (
          <Button variant="outline" onClick={() => void load()} className="mb-4">
            Retry
          </Button>
        )}

        {/* ------------------------------------------------------ Filters */}
        <div className="mb-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          <div className="relative min-w-0 flex-1 sm:min-w-56">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-text/45" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or location…"
              aria-label="Search reports by title or location"
              className="w-full rounded-xl border border-navy/20 dark:border-white/15 bg-white dark:bg-slate-900 py-2.5 pl-10 pr-3.5 text-sm text-slate-text outline-none transition-colors placeholder:text-slate-text/40 focus:border-teal focus:ring-2 focus:ring-teal/20"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as '' | ReportType)}
            className={selectClass}
            aria-label="Filter by type"
          >
            <option value="">All types</option>
            <option value="lost">Lost</option>
            <option value="found">Found</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as '' | ReportStatus)
            }
            className={selectClass}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {ALL_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <Spinner label="Loading reports…" />
        ) : reports.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No reports found"
            message="No reports match the current filters. Try clearing the search or choosing a different type or status."
          />
        ) : (
          <ul className="space-y-3">
            {reports.map((report) => {
              const busy = busyId === report.id
              return (
                <li
                  key={report.id}
                  className="rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 p-4 shadow-sm sm:p-5"
                >
                  <div className="flex gap-4">
                    {report.image_url ? (
                      <img
                        src={report.image_url}
                        alt={report.title}
                        className="hidden h-20 w-20 shrink-0 rounded-xl object-cover sm:block"
                      />
                    ) : (
                      <span className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-navy/5 dark:bg-white/5 text-slate-text/40 sm:flex">
                        <ImageOff className="h-7 w-7" />
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ReportTypeBadge type={report.report_type} />
                        <ReportStatusBadge status={report.status} />
                        {report.category_name && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-text/70">
                            <Tag className="h-3 w-3" />
                            {report.category_name}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1.5 truncate text-base font-semibold text-navy dark:text-slate-100">
                        {report.title}
                      </h3>

                      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-text/70">
                        <span>
                          Reported by{' '}
                          <span className="font-medium text-navy dark:text-slate-100">
                            {report.reporter?.full_name ?? 'a ReFind user'}
                          </span>
                          {report.reporter?.email && (
                            <> · {report.reporter.email}</>
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {report.location}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {report.report_type === 'lost' ? 'Lost on ' : 'Found on '}
                          {formatItemDate(report.item_date)}
                        </span>
                        <span>Filed {formatDateTime(report.created_at)}</span>
                      </p>

                      {/* -------------------------------------- Actions */}
                      <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                        <Link
                          to={`/items/${report.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-navy-light"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          View public page
                        </Link>

                        {ALL_STATUSES.filter((s) => s !== report.status).map(
                          (status) =>
                            status === 'removed' ? (
                              <ConfirmAction
                                key={status}
                                label="Remove"
                                confirmLabel="Yes, remove"
                                confirmHint="The report disappears from public browse and search. Only you and its owner can still see it."
                                tone="danger"
                                disabled={busy}
                                onConfirm={() => changeStatus(report, status)}
                              />
                            ) : (
                              <button
                                key={status}
                                type="button"
                                disabled={busy}
                                onClick={() => void changeStatus(report, status)}
                                className={statusButtonClass}
                              >
                                Set {status.charAt(0).toUpperCase() + status.slice(1)}
                              </button>
                            ),
                        )}

                        <ConfirmAction
                          label={
                            <>
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete permanently
                            </>
                          }
                          confirmLabel="Yes, delete forever"
                          confirmHint="Warning: this permanently deletes the report, together with all of its claims and its private identifying details. This cannot be undone — use Remove instead if you only want to hide it."
                          tone="danger"
                          disabled={busy}
                          onConfirm={() => removeReport(report)}
                        />
                      </div>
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
