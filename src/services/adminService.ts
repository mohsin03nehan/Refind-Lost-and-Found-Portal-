import { supabase } from '../lib/supabaseClient'
import type {
  Claim,
  ClaimStatus,
  ItemReport,
  Profile,
  ReportStatus,
  ReportType,
  UserRole,
} from '../types/database'

/**
 * Admin service — every query/mutation for the Phase 6 admin dashboard.
 *
 * SECURITY MODEL:
 *  - Every function here assumes the caller is an admin, but the UI is
 *    NOT the enforcement: RLS is. Admin policies (migration 003) let an
 *    admin read/update/delete all profiles, reports and claims, and the
 *    guard trigger (migration 002) refuses role/suspension changes from
 *    anyone who is not an admin. If a non-admin somehow calls these
 *    functions, the database returns an error or zero rows — and this
 *    service surfaces that as a clear message instead of failing
 *    silently.
 *  - `private_verification_details` is selected ONLY by getAllClaims,
 *    for the admin claim desk. It is rendered ONLY inside ManageClaims'
 *    expandable review section — nowhere else in the app.
 *  - Claim decisions (D5: admin only) go through reviewClaim, which
 *    stamps reviewed_by / reviewed_at. The notification triggers
 *    (migration 005) then inform the claimant and the item's reporter
 *    automatically — the frontend never creates notifications.
 *  - Item status follows the claim decision: approving a claim marks
 *    the item 'claimed', completing a claim marks it 'returned'. No
 *    database trigger performs that flip, so reviewClaim does it as a
 *    second, admin-authorised update and reports it if it fails.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AdminStats {
  totalUsers: number
  totalReports: number
  lostReports: number
  foundReports: number
  activeReports: number
  pendingClaims: number
  /** Reports with status 'returned' — successful recoveries. */
  returnedReports: number
  suspendedUsers: number
}

export interface AdminUser extends Profile {
  report_count: number
}

export interface AdminPersonRef {
  id: string
  full_name: string
  email: string
}

export interface AdminReport extends ItemReport {
  category_name: string | null
  reporter: AdminPersonRef | null
}

export interface AdminClaimItem {
  id: string
  title: string
  image_url: string | null
  report_type: ReportType
  status: ReportStatus
  user_id: string // the reporter (finder)
}

/** A claim WITH its private verification details — admin review only. */
export interface AdminClaim extends Claim {
  item: AdminClaimItem | null
  claimant: AdminPersonRef | null
  reporter: AdminPersonRef | null
  reviewer: { id: string; full_name: string } | null
}

// ---------------------------------------------------------------------------
// Error helpers
// ---------------------------------------------------------------------------

interface PgErrorLike {
  code?: string
  message?: string
}

function friendlyAdminError(error: PgErrorLike, fallback: string): Error {
  const message = error.message ?? ''
  // Raised by the guard trigger in migration 002.
  if (/Only administrators can change/i.test(message)) {
    return new Error(
      'Only administrators can change a user role or suspension status. Your account does not have admin rights in the database.',
    )
  }
  if (error.code === '42501' || /row-level security/i.test(message)) {
    return new Error(
      'The database refused this action — it is restricted to administrators.',
    )
  }
  return new Error(fallback)
}

/** PostgREST updates that match zero rows mean RLS filtered the row out. */
function noRowError(what: string): Error {
  return new Error(
    `Could not update ${what} — the database returned no updated row. This usually means your account does not have admin rights.`,
  )
}

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------

type CountableTable = 'profiles' | 'item_reports' | 'claims'

async function exactCount(
  table: CountableTable,
  apply?: (query: ReturnType<typeof baseCountQuery>) => unknown,
): Promise<number> {
  let query = baseCountQuery(table)
  if (apply) query = apply(query) as typeof query
  const { count, error } = await query
  if (error) {
    throw new Error('Could not load the admin statistics. Please try again.')
  }
  return count ?? 0
}

function baseCountQuery(table: CountableTable) {
  return supabase.from(table).select('*', { count: 'exact', head: true })
}

/** Platform totals for the admin dashboard — every number is a real count query. */
export async function getAdminStats(): Promise<AdminStats> {
  const [
    totalUsers,
    totalReports,
    lostReports,
    foundReports,
    activeReports,
    pendingClaims,
    returnedReports,
    suspendedUsers,
  ] = await Promise.all([
    exactCount('profiles'),
    exactCount('item_reports'),
    exactCount('item_reports', (q) => q.eq('report_type', 'lost')),
    exactCount('item_reports', (q) => q.eq('report_type', 'found')),
    exactCount('item_reports', (q) => q.eq('status', 'active')),
    exactCount('claims', (q) => q.eq('status', 'pending')),
    exactCount('item_reports', (q) => q.eq('status', 'returned')),
    exactCount('profiles', (q) => q.eq('is_suspended', true)),
  ])
  return {
    totalUsers,
    totalReports,
    lostReports,
    foundReports,
    activeReports,
    pendingClaims,
    returnedReports,
    suspendedUsers,
  }
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

const PROFILE_COLUMNS =
  'id, full_name, email, phone, avatar_url, role, is_suspended, created_at, updated_at'

/**
 * All registered users, newest first, each with their total report
 * count (tallied client-side from a lightweight user_id-only query).
 */
export async function getAllUsers(): Promise<AdminUser[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .order('created_at', { ascending: false })
  if (error) {
    throw friendlyAdminError(error, 'Could not load the user list. Please try again.')
  }
  const users = (data ?? []) as Profile[]

  const counts = new Map<string, number>()
  const { data: reportRows } = await supabase
    .from('item_reports')
    .select('user_id')
  for (const row of (reportRows ?? []) as Array<{ user_id: string }>) {
    counts.set(row.user_id, (counts.get(row.user_id) ?? 0) + 1)
  }

  return users.map((user) => ({
    ...user,
    report_count: counts.get(user.id) ?? 0,
  }))
}

export async function setUserRole(
  userId: string,
  role: UserRole,
): Promise<void> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', userId)
    .select('id')
  if (error) {
    throw friendlyAdminError(error, 'Could not change the user role. Please try again.')
  }
  if (!data || data.length === 0) throw noRowError('the user role')
}

export async function setUserSuspended(
  userId: string,
  suspended: boolean,
): Promise<void> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ is_suspended: suspended })
    .eq('id', userId)
    .select('id')
  if (error) {
    throw friendlyAdminError(
      error,
      'Could not change the suspension status. Please try again.',
    )
  }
  if (!data || data.length === 0) throw noRowError('the suspension status')
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

export interface AdminReportFilters {
  reportType?: ReportType
  status?: ReportStatus
  search?: string
}

/** Same sanitising approach as the public browse search (itemService). */
function sanitizeSearchTerm(raw: string): string {
  return raw.replace(/[,()%*]/g, ' ').replace(/\s+/g, ' ').trim()
}

/**
 * ALL reports for moderation — including status 'removed', which the
 * public policies hide from everyone except the owner and admins. The
 * admin select policy returns every row, so no status filter is applied
 * unless the admin asks for one.
 */
export async function getAllReports(
  filters: AdminReportFilters = {},
): Promise<AdminReport[]> {
  let query = supabase
    .from('item_reports')
    .select('*, categories(name)')
    .order('created_at', { ascending: false })

  if (filters.reportType) query = query.eq('report_type', filters.reportType)
  if (filters.status) query = query.eq('status', filters.status)

  const term = filters.search ? sanitizeSearchTerm(filters.search) : ''
  if (term) {
    query = query.or(`title.ilike.%${term}%,location.ilike.%${term}%`)
  }

  const { data, error } = await query
  if (error) {
    throw friendlyAdminError(error, 'Could not load the reports. Please try again.')
  }

  const rows = (data ?? []) as unknown as Array<
    ItemReport & { categories: { name: string } | null }
  >

  // Reporter names/emails: one follow-up query (admins may read these).
  const reporterIds = [...new Set(rows.map((r) => r.user_id))]
  const reporters = new Map<string, AdminPersonRef>()
  if (reporterIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .in('id', reporterIds)
    for (const p of (profiles ?? []) as AdminPersonRef[]) {
      reporters.set(p.id, p)
    }
  }

  return rows.map(({ categories, ...report }) => ({
    ...report,
    category_name: categories?.name ?? null,
    reporter: reporters.get(report.user_id) ?? null,
  }))
}

export async function setReportStatus(
  reportId: string,
  status: ReportStatus,
): Promise<void> {
  const { data, error } = await supabase
    .from('item_reports')
    .update({ status })
    .eq('id', reportId)
    .select('id')
  if (error) {
    throw friendlyAdminError(error, 'Could not change the report status. Please try again.')
  }
  if (!data || data.length === 0) throw noRowError('the report status')
}

/**
 * Hard-delete a report. The database cascades: its claims, its private
 * identifying details and its claim notifications' links are removed or
 * detached with it (see the FK definitions in migration 001).
 */
export async function deleteReport(reportId: string): Promise<void> {
  const { data, error } = await supabase
    .from('item_reports')
    .delete()
    .eq('id', reportId)
    .select('id')
  if (error) {
    throw friendlyAdminError(error, 'Could not delete the report. Please try again.')
  }
  if (!data || data.length === 0) throw noRowError('the report')
}

// ---------------------------------------------------------------------------
// Claims
// ---------------------------------------------------------------------------

const CLAIM_ADMIN_SELECT =
  '*, item_reports(id, title, image_url, report_type, status, user_id)'

/**
 * All claims for the admin claim desk, newest first, optionally filtered
 * by status. This is the ONLY query in the app that selects
 * `private_verification_details` — the result is rendered solely inside
 * ManageClaims' expandable review section.
 */
export async function getAllClaims(
  statusFilter?: ClaimStatus,
): Promise<AdminClaim[]> {
  let query = supabase
    .from('claims')
    .select(CLAIM_ADMIN_SELECT)
    .order('created_at', { ascending: false })
  if (statusFilter) query = query.eq('status', statusFilter)

  const { data, error } = await query
  if (error) {
    throw friendlyAdminError(error, 'Could not load the claims. Please try again.')
  }

  const rows = (data ?? []) as unknown as Array<
    Claim & { item_reports: AdminClaimItem | null }
  >

  // Claimant, reporter (item owner) and reviewer display info in one query.
  const personIds = new Set<string>()
  for (const row of rows) {
    personIds.add(row.claimant_id)
    if (row.item_reports?.user_id) personIds.add(row.item_reports.user_id)
    if (row.reviewed_by) personIds.add(row.reviewed_by)
  }
  const people = new Map<string, AdminPersonRef>()
  if (personIds.size > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .in('id', [...personIds])
    for (const p of (profiles ?? []) as AdminPersonRef[]) {
      people.set(p.id, p)
    }
  }

  return rows.map(({ item_reports, ...claim }) => {
    const reviewerProfile = claim.reviewed_by
      ? people.get(claim.reviewed_by)
      : undefined
    return {
      ...claim,
      item: item_reports,
      claimant: people.get(claim.claimant_id) ?? null,
      reporter: item_reports
        ? (people.get(item_reports.user_id) ?? null)
        : null,
      reviewer: reviewerProfile
        ? { id: reviewerProfile.id, full_name: reviewerProfile.full_name }
        : null,
    }
  })
}

export type ClaimDecision = 'approved' | 'rejected' | 'completed'

/**
 * Record an admin's claim decision (D5 — admins are the ONLY users who
 * can change a claim's status; RLS enforces it). Stamps reviewed_by and
 * reviewed_at, then moves the linked item along its lifecycle:
 * approved -> item 'claimed', completed -> item 'returned'
 * (rejected leaves the item untouched, so it stays claimable). The
 * notification triggers inform the claimant and reporter automatically.
 */
export async function reviewClaim(
  claimId: string,
  adminId: string,
  decision: ClaimDecision,
): Promise<Claim> {
  const { data, error } = await supabase
    .from('claims')
    .update({
      status: decision,
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', claimId)
    .select('*')
    .single()
  if (error || !data) {
    throw friendlyAdminError(
      error ?? {},
      'Could not save the claim decision. It may have been changed already — please reload the list.',
    )
  }
  const claim = data as Claim

  const itemStatus: ReportStatus | null =
    decision === 'approved'
      ? 'claimed'
      : decision === 'completed'
        ? 'returned'
        : null

  if (itemStatus) {
    const { error: itemError } = await supabase
      .from('item_reports')
      .update({ status: itemStatus })
      .eq('id', claim.item_report_id)
    if (itemError) {
      throw new Error(
        `The claim was marked ${decision}, but updating the item's status to "${itemStatus}" failed. Please set the item status manually in Manage Reports.`,
      )
    }
  }

  return claim
}
