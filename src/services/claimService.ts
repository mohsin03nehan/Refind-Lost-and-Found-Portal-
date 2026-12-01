import { supabase } from '../lib/supabaseClient'
import type { Claim, ClaimStatus, ReportStatus, ReportType } from '../types/database'

/**
 * Claim service — every read/write for item claims (Phase 5).
 *
 * SECURITY MODEL (decision D5, enforced by RLS in migration 003):
 *  - Claims are operated by an ADMIN ONLY. This service therefore has
 *    NO function that changes a claim's status — the UI cannot approve
 *    or reject a claim, and the database would refuse it anyway.
 *  - `private_verification_details` is WRITE-ONLY here: it is sent once
 *    by submitClaim and is NEVER selected back by any list/detail
 *    query in this phase (the admin reads it in Phase 6). Every read
 *    below uses CLAIM_SAFE_COLUMNS, which excludes it.
 *  - A user cannot claim their own item (RLS insert policy) and can
 *    have only ONE pending claim per item (partial unique index).
 */

/** Claim columns that are safe to read into UI state (no private proof). */
const CLAIM_SAFE_COLUMNS =
  'id, item_report_id, claimant_id, reason, status, reviewed_by, reviewed_at, created_at, updated_at'

/** A claim row WITHOUT the private verification details. */
export type ClaimRecord = Omit<Claim, 'private_verification_details'>

/** Public item fields shown alongside a claim. */
export interface ClaimItemInfo {
  id: string
  title: string
  image_url: string | null
  report_type: ReportType
  status: ReportStatus
  location: string
  item_date: string
}

export interface MyClaim extends ClaimRecord {
  item: ClaimItemInfo | null
}

export interface ClaimantInfo {
  id: string
  full_name: string
  avatar_url: string | null
}

/** A claim on one of MY items — view-only for the finder (D5). */
export interface ClaimOnMyItem extends ClaimRecord {
  item: ClaimItemInfo | null
  claimant: ClaimantInfo | null
}

const ITEM_EMBED =
  'item_reports(id, title, image_url, report_type, status, location, item_date)'

interface PgErrorLike {
  code?: string
  message?: string
}

function friendlyClaimError(error: PgErrorLike): Error {
  // 23505 = Postgres unique_violation. On insert this is the partial
  // unique index: one pending claim per claimant per item.
  if (error.code === '23505') {
    return new Error(
      'You already have a pending claim for this item. Please wait for the admin to review it.',
    )
  }
  // 42501 = RLS refusal, e.g. trying to claim your own item.
  if (
    error.code === '42501' ||
    /row-level security/i.test(error.message ?? '')
  ) {
    return new Error(
      "You can't claim this item — for example, you cannot claim an item you reported yourself.",
    )
  }
  return new Error('Could not submit your claim. Please try again.')
}

// ---------------------------------------------------------------------------
// Submit a claim
// ---------------------------------------------------------------------------

/**
 * Submit a claim for a found item. The private verification details are
 * written here and never read back by this phase's UI. The database
 * trigger (migration 005) notifies the admins and the item's reporter.
 */
export async function submitClaim(
  claimantId: string,
  itemReportId: string,
  reason: string,
  privateVerificationDetails: string,
): Promise<ClaimRecord> {
  const { data, error } = await supabase
    .from('claims')
    .insert({
      item_report_id: itemReportId,
      claimant_id: claimantId,
      reason: reason.trim(),
      private_verification_details: privateVerificationDetails.trim(),
      status: 'pending',
    })
    .select(CLAIM_SAFE_COLUMNS)
    .single()
  if (error) throw friendlyClaimError(error)
  return data as ClaimRecord
}

// ---------------------------------------------------------------------------
// Reads — claimant side
// ---------------------------------------------------------------------------

/** My most recent claim on one item, or null if I have never claimed it. */
export async function getMyClaimForItem(
  claimantId: string,
  itemReportId: string,
): Promise<ClaimRecord | null> {
  const { data, error } = await supabase
    .from('claims')
    .select(CLAIM_SAFE_COLUMNS)
    .eq('claimant_id', claimantId)
    .eq('item_report_id', itemReportId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw new Error('Could not check your claims. Please try again.')
  return (data as ClaimRecord | null) ?? null
}

/** All claims I submitted, newest first, each with its item's public info. */
export async function getMyClaims(claimantId: string): Promise<MyClaim[]> {
  const { data, error } = await supabase
    .from('claims')
    .select(`${CLAIM_SAFE_COLUMNS}, ${ITEM_EMBED}`)
    .eq('claimant_id', claimantId)
    .order('created_at', { ascending: false })
  if (error) throw new Error('Could not load your claims. Please try again.')

  const rows = (data ?? []) as unknown as Array<
    ClaimRecord & { item_reports: ClaimItemInfo | null }
  >
  return rows.map(({ item_reports, ...claim }) => ({
    ...claim,
    item: item_reports,
  }))
}

// ---------------------------------------------------------------------------
// Reads — finder side (view only, D5)
// ---------------------------------------------------------------------------

/**
 * Claims submitted for items I reported. I can VIEW these (who claimed,
 * their reason, the current status) but I can never change a status —
 * only an admin operates claims.
 */
export async function getClaimsForMyItems(
  userId: string,
): Promise<ClaimOnMyItem[]> {
  const { data, error } = await supabase
    .from('claims')
    .select(
      `${CLAIM_SAFE_COLUMNS}, item_reports!inner(id, title, image_url, report_type, status, location, item_date, user_id)`,
    )
    .eq('item_reports.user_id', userId)
    .order('created_at', { ascending: false })
  if (error) {
    throw new Error('Could not load claims on your items. Please try again.')
  }

  const rows = (data ?? []) as unknown as Array<
    ClaimRecord & {
      item_reports:
        | (ClaimItemInfo & { user_id: string })
        | null
    }
  >

  // Claimant display info: separate query, safe columns only
  // (full_name + avatar — never phone or email).
  const claimantIds = [...new Set(rows.map((r) => r.claimant_id))]
  const claimants = new Map<string, ClaimantInfo>()
  if (claimantIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url')
      .in('id', claimantIds)
    for (const p of (profiles ?? []) as ClaimantInfo[]) {
      claimants.set(p.id, p)
    }
  }

  return rows.map(({ item_reports, ...claim }) => {
    const item: ClaimItemInfo | null = item_reports
      ? {
          id: item_reports.id,
          title: item_reports.title,
          image_url: item_reports.image_url,
          report_type: item_reports.report_type,
          status: item_reports.status,
          location: item_reports.location,
          item_date: item_reports.item_date,
        }
      : null
    return { ...claim, item, claimant: claimants.get(claim.claimant_id) ?? null }
  })
}

// ---------------------------------------------------------------------------
// Dashboard counts
// ---------------------------------------------------------------------------

export interface MyClaimCounts {
  total: number
  pending: number
  approved: number
}

async function countClaims(
  claimantId: string,
  status?: ClaimStatus,
): Promise<number> {
  let query = supabase
    .from('claims')
    .select('*', { count: 'exact', head: true })
    .eq('claimant_id', claimantId)
  if (status) query = query.eq('status', status)
  const { count, error } = await query
  if (error) throw new Error('Could not count your claims. Please try again.')
  return count ?? 0
}

/** Real claim counts for the user dashboard — always queried, never typed in. */
export async function getMyClaimCounts(
  claimantId: string,
): Promise<MyClaimCounts> {
  const [total, pending, approved] = await Promise.all([
    countClaims(claimantId),
    countClaims(claimantId, 'pending'),
    countClaims(claimantId, 'approved'),
  ])
  return { total, pending, approved }
}
