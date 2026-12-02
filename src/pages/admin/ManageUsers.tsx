import { Search, UsersRound } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ConfirmAction } from '../../components/admin/ConfirmAction'
import { ErrorBanner, SuccessBanner } from '../../components/auth/AuthCard'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from '../../context/AuthContext'
import { formatDateTime } from '../../lib/format'
import {
  getAllUsers,
  setUserRole,
  setUserSuspended,
  type AdminUser,
} from '../../services/adminService'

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

function RoleBadge({ role }: { role: AdminUser['role'] }) {
  return role === 'admin' ? (
    <span className="inline-flex items-center rounded-full bg-navy px-2.5 py-0.5 text-xs font-semibold text-white">
      Admin
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-navy/10 px-2.5 py-0.5 text-xs font-semibold text-navy dark:text-slate-100">
      User
    </span>
  )
}

function AccountBadge({ suspended }: { suspended: boolean }) {
  return suspended ? (
    <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
      Suspended
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-success-light px-2.5 py-0.5 text-xs font-semibold text-success-dark">
      Active
    </span>
  )
}

/**
 * Manage Users (Module 11) — every registered user with role and
 * suspension controls. Changes are written to `profiles` and enforced
 * by the database: the guard trigger (migration 002) only lets an
 * admin change role / is_suspended, and RLS (migration 003) only lets
 * an admin update someone else's row at all. The signed-in admin's own
 * row is locked here so an admin cannot demote or suspend themselves.
 */
export function ManageUsers() {
  const { profile: currentAdmin } = useAuth()

  const [users, setUsers] = useState<AdminUser[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setUsers(await getAllUsers())
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load the user list. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load, reloadKey])

  const visibleUsers = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return users
    return users.filter(
      (u) =>
        u.full_name.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term),
    )
  }, [users, search])

  const patchUser = (id: string, patch: Partial<AdminUser>) =>
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)))

  const runAction = async (
    userRow: AdminUser,
    action: () => Promise<void>,
    patch: Partial<AdminUser>,
    successMessage: string,
  ) => {
    setBusyId(userRow.id)
    setError(null)
    setSuccess(null)
    try {
      await action()
      patchUser(userRow.id, patch)
      setSuccess(successMessage)
    } catch (err) {
      // The action failed (e.g. RLS refused) — the banner explains what
      // happened; ConfirmAction resets itself either way.
      setError(
        err instanceof Error
          ? err.message
          : `Could not update ${userRow.full_name}. Please try again.`,
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-2.5 text-2xl font-bold sm:text-3xl">
        <UsersRound className="h-7 w-7 text-teal-dark dark:text-teal" />
        Manage Users
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-text/85 sm:text-base">
        All registered ReFind users. Promoting, demoting and suspending
        are admin-only powers — the database itself refuses these changes
        from any non-admin account, whatever the browser sends.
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
            Reload users
          </Button>
        )}

        <div className="relative mb-5 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-text/45" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            aria-label="Search users by name or email"
            className="w-full rounded-xl border border-navy/20 dark:border-white/15 bg-white dark:bg-slate-900 py-2.5 pl-10 pr-3.5 text-sm text-slate-text outline-none transition-colors placeholder:text-slate-text/40 focus:border-teal focus:ring-2 focus:ring-teal/20"
          />
        </div>

        {loading ? (
          <Spinner label="Loading users…" />
        ) : visibleUsers.length === 0 ? (
          <EmptyState
            icon={UsersRound}
            title={users.length === 0 ? 'No registered users yet' : 'No users match your search'}
            message={
              users.length === 0
                ? 'Users who sign up for ReFind will appear here.'
                : 'Try a different name or email, or clear the search box.'
            }
          />
        ) : (
          <ul className="space-y-3">
            {visibleUsers.map((userRow) => {
              const isSelf = currentAdmin?.id === userRow.id
              const busy = busyId === userRow.id
              return (
                <li
                  key={userRow.id}
                  className="rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 p-4 shadow-sm sm:p-5"
                >
                  <div className="flex flex-wrap items-start gap-3.5">
                    {userRow.avatar_url ? (
                      <img
                        src={userRow.avatar_url}
                        alt=""
                        className="h-11 w-11 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
                        {initialsOf(userRow.full_name)}
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-base font-semibold text-navy dark:text-slate-100">
                          {userRow.full_name}
                        </span>
                        <RoleBadge role={userRow.role} />
                        <AccountBadge suspended={userRow.is_suspended} />
                      </div>
                      <p className="mt-1 break-all text-sm text-slate-text/80">
                        {userRow.email}
                      </p>
                      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-text/65">
                        <span>Phone: {userRow.phone ?? '—'}</span>
                        <span>
                          {userRow.report_count}{' '}
                          {userRow.report_count === 1 ? 'report' : 'reports'}
                        </span>
                        <span>Joined {formatDateTime(userRow.created_at)}</span>
                      </p>
                    </div>

                    <div className="flex flex-col items-stretch gap-2 sm:items-end">
                      {isSelf ? (
                        <span className="rounded-lg bg-navy/5 dark:bg-white/5 px-3 py-2 text-xs font-medium text-slate-text/75">
                          This is you — your own role and suspension
                          cannot be changed here.
                        </span>
                      ) : (
                        <>
                          {userRow.role === 'admin' ? (
                            <ConfirmAction
                              label="Demote to User"
                              confirmLabel="Yes, demote"
                              confirmHint={`${userRow.full_name} will lose all admin powers immediately.`}
                              tone="outline"
                              disabled={busy}
                              onConfirm={() =>
                                runAction(
                                  userRow,
                                  () => setUserRole(userRow.id, 'user'),
                                  { role: 'user' },
                                  `${userRow.full_name} is now a regular user.`,
                                )
                              }
                            />
                          ) : (
                            <ConfirmAction
                              label="Promote to Admin"
                              confirmLabel="Yes, promote"
                              confirmHint={`${userRow.full_name} will gain full admin powers, including claim decisions and user management.`}
                              tone="navy"
                              disabled={busy}
                              onConfirm={() =>
                                runAction(
                                  userRow,
                                  () => setUserRole(userRow.id, 'admin'),
                                  { role: 'admin' },
                                  `${userRow.full_name} is now an admin.`,
                                )
                              }
                            />
                          )}

                          {userRow.is_suspended ? (
                            <ConfirmAction
                              label="Unsuspend"
                              confirmLabel="Yes, unsuspend"
                              tone="teal"
                              disabled={busy}
                              onConfirm={() =>
                                runAction(
                                  userRow,
                                  () => setUserSuspended(userRow.id, false),
                                  { is_suspended: false },
                                  `${userRow.full_name} has been unsuspended.`,
                                )
                              }
                            />
                          ) : (
                            <ConfirmAction
                              label="Suspend"
                              confirmLabel="Yes, suspend"
                              confirmHint={`${userRow.full_name}'s account will be flagged as suspended across the admin dashboard. You can unsuspend it at any time.`}
                              tone="danger"
                              disabled={busy}
                              onConfirm={() =>
                                runAction(
                                  userRow,
                                  () => setUserSuspended(userRow.id, true),
                                  { is_suspended: true },
                                  `${userRow.full_name} has been suspended.`,
                                )
                              }
                            />
                          )}
                        </>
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
