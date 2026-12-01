import { supabase } from '../lib/supabaseClient'
import type {
  Category,
  ItemReport,
  ReportStatus,
  ReportType,
} from '../types/database'

/**
 * Item service — every read/write for item reports (Phase 4).
 *
 * PRIVACY RULES enforced here (defence in depth on top of RLS):
 *  - Public queries select an explicit, safe column list from
 *    `item_reports` and join only the category name.
 *  - `item_private_details` is touched ONLY by createReport (the insert,
 *    for the signed-in owner). It is NEVER queried by any public page,
 *    so identifying details cannot leak into browse/search/details.
 *  - Reporter info on detail pages is fetched with an explicit safe
 *    column list (id, full_name, avatar_url, created_at) — never
 *    phone or email.
 */

export interface PublicItemReport extends ItemReport {
  categories: { name: string } | null
}

export interface ReporterInfo {
  id: string
  full_name: string
  avatar_url: string | null
  created_at: string
}

export interface ItemWithReporter extends PublicItemReport {
  reporter: ReporterInfo | null
}

const PUBLIC_ITEM_COLUMNS =
  'id, user_id, title, description, category_id, report_type, item_date, location, image_url, status, created_at, updated_at'

const PUBLIC_ITEM_SELECT = `${PUBLIC_ITEM_COLUMNS}, categories(name)`

const MAX_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB — matches decision D9

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

/** All item categories from the database, ordered by name. */
export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, description, created_at')
    .order('name', { ascending: true })
  if (error) throw new Error('Could not load categories. Please try again.')
  return (data ?? []) as Category[]
}

// ---------------------------------------------------------------------------
// Image upload
// ---------------------------------------------------------------------------

/**
 * Upload an item photo to the `item-images` bucket inside the user's own
 * folder (`<userId>/<timestamp>-<file>` — required by the storage
 * policies in migration 004). Returns the public URL.
 */
export async function uploadItemImage(userId: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (PNG, JPG, or similar).')
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('That image is too large. Please choose one under 5 MB.')
  }

  const safeName =
    file.name
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'photo.jpg'
  const path = `${userId}/${Date.now()}-${safeName}`

  const { error } = await supabase.storage
    .from('item-images')
    .upload(path, file, { cacheControl: '3600', upsert: false })
  if (error) throw new Error('Image upload failed. Please try again.')

  const { data } = supabase.storage.from('item-images').getPublicUrl(path)
  return data.publicUrl
}

// ---------------------------------------------------------------------------
// Create a report
// ---------------------------------------------------------------------------

export interface CreateReportInput {
  report_type: ReportType
  title: string
  description: string
  category_id: string
  item_date: string
  location: string
  identifying_details?: string
  imageFile?: File | null
}

/**
 * Create a lost/found report for the signed-in user. Uploads the photo
 * first (if any), inserts the public report, then — only if the user
 * provided identifying details — inserts them into the SEPARATE private
 * table `item_private_details` (decision D2). A failure of the private
 * insert is surfaced as an error, never silently swallowed.
 */
export async function createReport(
  userId: string,
  input: CreateReportInput,
): Promise<ItemReport> {
  let imageUrl: string | null = null
  if (input.imageFile) {
    imageUrl = await uploadItemImage(userId, input.imageFile)
  }

  const { data, error } = await supabase
    .from('item_reports')
    .insert({
      user_id: userId,
      title: input.title.trim(),
      description: input.description.trim(),
      category_id: input.category_id,
      report_type: input.report_type,
      item_date: input.item_date,
      location: input.location.trim(),
      image_url: imageUrl,
      status: 'active',
    })
    .select(PUBLIC_ITEM_COLUMNS)
    .single()
  if (error) {
    throw new Error('Could not publish your report. Please try again.')
  }
  const report = data as ItemReport

  const privateDetails = input.identifying_details?.trim()
  if (privateDetails) {
    const { error: privateError } = await supabase
      .from('item_private_details')
      .insert({
        item_report_id: report.id,
        identifying_details: privateDetails,
      })
    if (privateError) {
      throw new Error(
        'Your report was published, but saving your private identifying details failed. Please edit the report later or contact support so the details are not lost.',
      )
    }
  }

  return report
}

// ---------------------------------------------------------------------------
// Browse / search / filter
// ---------------------------------------------------------------------------

export type ItemSort = 'newest' | 'oldest' | 'item_date_desc' | 'item_date_asc'

export interface ItemFilters {
  reportType?: ReportType
  categoryId?: string
  search?: string
  location?: string
  status?: ReportStatus
  dateFrom?: string
  dateTo?: string
  sort?: ItemSort
  limit?: number
}

/**
 * Strip characters that would break (or inject into) a PostgREST `or()`
 * filter string: commas and parentheses are syntax, % and * are
 * wildcards in LIKE patterns.
 */
function sanitizeSearchTerm(raw: string): string {
  return raw.replace(/[,()%*]/g, ' ').replace(/\s+/g, ' ').trim()
}

function sanitizeIlikeValue(raw: string): string {
  return raw.replace(/[%_]/g, ' ').replace(/\s+/g, ' ').trim()
}

/** List public item reports with filters. Always live database data. */
export async function getItems(
  filters: ItemFilters = {},
): Promise<PublicItemReport[]> {
  let query = supabase.from('item_reports').select(PUBLIC_ITEM_SELECT)

  if (filters.reportType) query = query.eq('report_type', filters.reportType)
  if (filters.categoryId) query = query.eq('category_id', filters.categoryId)
  if (filters.status) {
    query = query.eq('status', filters.status)
  } else {
    // Public listings never include admin-removed reports (RLS also
    // hides them from everyone except the owner and admins).
    query = query.neq('status', 'removed')
  }
  if (filters.dateFrom) query = query.gte('item_date', filters.dateFrom)
  if (filters.dateTo) query = query.lte('item_date', filters.dateTo)

  const location = filters.location
    ? sanitizeIlikeValue(filters.location)
    : ''
  if (location) query = query.ilike('location', `%${location}%`)

  const term = filters.search ? sanitizeSearchTerm(filters.search) : ''
  if (term) {
    query = query.or(
      `title.ilike.%${term}%,description.ilike.%${term}%,location.ilike.%${term}%`,
    )
  }

  switch (filters.sort) {
    case 'oldest':
      query = query.order('created_at', { ascending: true })
      break
    case 'item_date_desc':
      query = query.order('item_date', { ascending: false })
      break
    case 'item_date_asc':
      query = query.order('item_date', { ascending: true })
      break
    case 'newest':
    default:
      query = query.order('created_at', { ascending: false })
      break
  }

  if (filters.limit) query = query.limit(filters.limit)

  const { data, error } = await query
  if (error) throw new Error('Could not load items. Please try again.')
  return (data ?? []) as unknown as PublicItemReport[]
}

// ---------------------------------------------------------------------------
// Item details
// ---------------------------------------------------------------------------

/**
 * One public item report plus safe reporter info. Returns null when the
 * report does not exist or is not visible to the caller (e.g. a removed
 * report viewed by a non-owner — RLS hides it).
 */
export async function getItemById(id: string): Promise<ItemWithReporter | null> {
  const { data, error } = await supabase
    .from('item_reports')
    .select(PUBLIC_ITEM_SELECT)
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error('Could not load this item. Please try again.')
  if (!data) return null

  const item = data as unknown as PublicItemReport

  // Reporter info: separate query with an explicit SAFE column list.
  // phone and email are never selected for the public reporter view.
  let reporter: ReporterInfo | null = null
  const { data: profileData } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, created_at')
    .eq('id', item.user_id)
    .maybeSingle()
  if (profileData) reporter = profileData as ReporterInfo

  return { ...item, reporter }
}

// ---------------------------------------------------------------------------
// My reports (owner management)
// ---------------------------------------------------------------------------

/** All of the signed-in user's own reports, newest first. */
export async function getMyReports(userId: string): Promise<PublicItemReport[]> {
  const { data, error } = await supabase
    .from('item_reports')
    .select(PUBLIC_ITEM_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw new Error('Could not load your reports. Please try again.')
  return (data ?? []) as unknown as PublicItemReport[]
}

/** Statuses a report owner is allowed to set from "My Reports". */
export type OwnerReportStatus = 'resolved' | 'returned' | 'active'

export async function updateMyReportStatus(
  reportId: string,
  status: OwnerReportStatus,
): Promise<void> {
  const { error } = await supabase
    .from('item_reports')
    .update({ status })
    .eq('id', reportId)
  if (error) {
    throw new Error('Could not update the report status. Please try again.')
  }
}

export interface MyReportCounts {
  total: number
  lost: number
  found: number
  active: number
  /** resolved + returned combined. */
  resolvedOrReturned: number
}

async function countMyReportsWhere(
  userId: string,
  apply?: (query: ReturnType<typeof baseMyReportsCountQuery>) => unknown,
): Promise<number> {
  let query = baseMyReportsCountQuery(userId)
  if (apply) query = apply(query) as typeof query
  const { count, error } = await query
  if (error) throw new Error('Could not count your reports. Please try again.')
  return count ?? 0
}

function baseMyReportsCountQuery(userId: string) {
  return supabase
    .from('item_reports')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
}

/** Real report counts for the user dashboard — always queried live. */
export async function getMyReportCounts(
  userId: string,
): Promise<MyReportCounts> {
  const [total, lost, found, active, resolvedOrReturned] = await Promise.all([
    countMyReportsWhere(userId),
    countMyReportsWhere(userId, (q) => q.eq('report_type', 'lost')),
    countMyReportsWhere(userId, (q) => q.eq('report_type', 'found')),
    countMyReportsWhere(userId, (q) => q.eq('status', 'active')),
    countMyReportsWhere(userId, (q) =>
      q.in('status', ['resolved', 'returned']),
    ),
  ])
  return { total, lost, found, active, resolvedOrReturned }
}

/**
 * Delete one of the signed-in user's own reports (RLS enforces
 * ownership). Also makes a best-effort attempt to remove the report's
 * photo from the `item-images` bucket; storage failures are ignored
 * because the report row is already gone.
 */
export async function deleteMyReport(reportId: string): Promise<void> {
  // Fetch the image URL first (owner can read their own report).
  const { data: row } = await supabase
    .from('item_reports')
    .select('image_url')
    .eq('id', reportId)
    .maybeSingle()

  const { error } = await supabase
    .from('item_reports')
    .delete()
    .eq('id', reportId)
  if (error) {
    throw new Error('Could not delete the report. Please try again.')
  }

  const imageUrl = (row as { image_url: string | null } | null)?.image_url
  if (imageUrl) {
    try {
      const marker = '/item-images/'
      const idx = imageUrl.indexOf(marker)
      if (idx >= 0) {
        const path = decodeURIComponent(imageUrl.slice(idx + marker.length))
        if (path) {
          await supabase.storage.from('item-images').remove([path])
        }
      }
    } catch {
      // Best effort only — never fail the delete over storage cleanup.
    }
  }
}
