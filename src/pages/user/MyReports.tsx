import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Eye,
  ImageOff,
  MapPin,
  PackageCheck,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBanner, SuccessBanner } from '../../components/auth/AuthCard'
import { ReportTypeBadge } from '../../components/items/ItemCard'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import { ReportStatusBadge } from '../../components/ui/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import { formatItemDate } from '../../lib/format'
import {
  deleteMyReport,
  getMyReports,
  updateMyReportStatus,
  type OwnerReportStatus,
  type PublicItemReport,
} from '../../services/itemService'

/**
 * My Reports — the signed-in user's own lost/found reports, loaded live
 * from Supabase, with owner actions (mark returned / resolved, reopen,
 * delete) enforced by RLS in the database.
 */
export function MyReports() {
  const { user } = useAuth()

  const [reports, setReports] = useState<PublicItemReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const load = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError(null)
    try {
      const rows = await getMyReports(user.id)
      setReports(rows)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load your reports. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void load()
  }, [load, reloadKey])

  const changeStatus = async (
    report: PublicItemReport,
    status: OwnerReportStatus,
    successMessage: string,
  ) => {
    setBusyId(report.id)
    setError(null)
    setSuccess(null)
    try {
      await updateMyReportStatus(report.id, status)
      setReports((prev) =>
        prev.map((r) => (r.id === report.id ? { ...r, status } : r)),
      )
      setSuccess(successMessage)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not update the report. Please try again.',
      )
    } finally {
      setBusyId(null)
    }
  }

  const removeReport = async (report: PublicItemReport) => {
    setBusyId(report.id)
    setError(null)
    setSuccess(null)
    try {
      await deleteMyReport(report.id)
      setReports((prev) => prev.filter((r) => r.id !== report.id))
      setConfirmDeleteId(null)
      setSuccess(`"${report.title}" has been deleted.`)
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
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold sm:text-3xl">My Reports</h1>
      <p className="mt-2 text-sm leading-6 text-slate-text/85 sm:text-base">
        Every lost and found report you have submitted, with its current
        status. Mark an item returned or resolved once it is sorted, or
        reopen it if plans change.
      </p>

      <div className="mt-6">
        <SuccessBanner message={success} />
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
          <Spinner label="Loading your reports…" />
        ) : reports.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="You have not reported anything yet"
            message="When you report a lost or found item, it will appear here so you can track and manage it."
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <ButtonLink to="/report-lost" variant="primary">
                Report a Lost Item
              </ButtonLink>
              <ButtonLink to="/report-found" variant="accent">
                Report a Found Item
              </ButtonLink>
            </div>
          </EmptyState>
        ) : (
          <ul className="space-y-4">
            {reports.map((report) => {
              const busy = busyId === report.id
              const confirmingDelete = confirmDeleteId === report.id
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
                        <ImageOff className="h-6 w-6" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ReportTypeBadge type={report.report_type} />
                        <ReportStatusBadge status={report.status} />
                        {report.categories?.name && (
                          <span className="text-xs font-medium text-slate-text/70">
                            {report.categories.name}
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/items/${report.id}`}
                        className="mt-1.5 block truncate text-base font-semibold text-navy dark:text-slate-100 hover:text-teal-dark dark:hover:text-teal"
                      >
                        {report.title}
                      </Link>
                      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-text/70">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {report.location}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {report.report_type === 'lost' ? 'Lost on ' : 'Found on '}
                          {formatItemDate(report.item_date)}
                        </span>
                      </p>
                    </div>
                  </div>

                  {report.status === 'removed' && (
                    <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-200">
                      This report was removed by an administrator and is no
                      longer public. You can delete it, but it cannot be
                      reopened.
                    </p>
                  )}

                  {confirmingDelete ? (
                    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-red-50 px-3.5 py-3 dark:bg-red-950/50">
                      <p className="text-sm font-medium text-red-700 dark:text-red-200">
                        Delete this report permanently?
                      </p>
                      <span className="flex gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void removeReport(report)}
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
                        >
                          {busy ? 'Deleting…' : 'Yes, delete'}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-navy/20 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-navy dark:text-slate-100 transition-colors hover:bg-navy/5 dark:hover:bg-white/5 disabled:opacity-60"
                        >
                          Cancel
                        </button>
                      </span>
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link
                        to={`/items/${report.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-navy/20 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-navy dark:text-slate-100 transition-colors hover:bg-navy/5 dark:hover:bg-white/5"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Link>
                      {(report.status === 'active' ||
                        report.status === 'claimed') && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void changeStatus(
                                report,
                                'returned',
                                `"${report.title}" is now marked as Returned.`,
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-teal px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-dark disabled:opacity-60"
                          >
                            <PackageCheck className="h-3.5 w-3.5" />
                            Mark as Returned
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void changeStatus(
                                report,
                                'resolved',
                                `"${report.title}" is now marked as Resolved.`,
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-navy-light disabled:opacity-60"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark Resolved
                          </button>
                        </>
                      )}
                      {(report.status === 'resolved' ||
                        report.status === 'returned') && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void changeStatus(
                              report,
                              'active',
                              `"${report.title}" is active again.`,
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-teal px-3 py-1.5 text-xs font-semibold text-teal-dark dark:text-teal transition-colors hover:bg-teal/10 disabled:opacity-60"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reopen
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(report.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60 dark:border-red-900/60 dark:text-red-300 dark:hover:bg-red-950/50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
