/**
 * TypeScript types mirroring the ReFind Supabase (PostgreSQL) schema
 * designed in the pre-development plan. The SQL migrations that create
 * these tables arrive in Phase 2 — these types are the contract the
 * frontend is built against.
 */

export type UserRole = 'user' | 'admin'

export interface Profile {
  id: string // FK -> auth.users(id)
  full_name: string
  email: string
  phone: string | null
  avatar_url: string | null
  role: UserRole
  is_suspended: boolean
  created_at: string
  updated_at: string
}

export interface Category {
  id: string
  name: string
  description: string | null
  created_at: string
}

export type ReportType = 'lost' | 'found'

/** Lifecycle of an item report. `removed` is an admin moderation state. */
export type ReportStatus =
  | 'active'
  | 'claimed'
  | 'resolved'
  | 'returned'
  | 'removed'

export interface ItemReport {
  id: string
  user_id: string // FK -> profiles(id)
  title: string
  description: string
  category_id: string // FK -> categories(id)
  report_type: ReportType
  item_date: string // date lost / date found (ISO date)
  location: string // text only — no GPS
  image_url: string | null
  status: ReportStatus
  created_at: string
  updated_at: string
}

/**
 * Sensitive ownership clues live in this SEPARATE private table
 * (decision D2). One row per report. RLS (Phase 2) restricts reads to
 * the report's owner and admins only — never public.
 */
export interface ItemPrivateDetails {
  id: string
  item_report_id: string // FK -> item_reports(id), unique
  identifying_details: string | null
  created_at: string
  updated_at: string
}

/**
 * Claim lifecycle. Statuses are changed by an ADMIN ONLY (decision D5);
 * the finder may view claims on their own item but cannot change status.
 */
export type ClaimStatus = 'pending' | 'approved' | 'rejected' | 'completed'

export interface Claim {
  id: string
  item_report_id: string // FK -> item_reports(id)
  claimant_id: string // FK -> profiles(id)
  reason: string
  /** Never shown publicly — claimant, item reporter (view) and admin only. */
  private_verification_details: string
  status: ClaimStatus
  reviewed_by: string | null // FK -> profiles(id), an admin when set
  reviewed_at: string | null
  created_at: string
  updated_at: string
}

export type NotificationType =
  | 'claim_submitted'
  | 'claim_approved'
  | 'claim_rejected'
  | 'report_status'
  | 'admin_action'

export interface Notification {
  id: string
  user_id: string // FK -> profiles(id) — the recipient
  title: string
  message: string
  notification_type: NotificationType
  related_report_id: string | null // FK -> item_reports(id)
  related_claim_id: string | null // FK -> claims(id)
  is_read: boolean
  created_at: string
}
