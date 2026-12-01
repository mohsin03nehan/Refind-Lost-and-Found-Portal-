import { CLAIM_STATUS_META, REPORT_STATUS_META } from '../../lib/constants'
import type { ClaimStatus, ReportStatus } from '../../types/database'

const base =
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold'

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  const meta = REPORT_STATUS_META[status]
  return <span className={`${base} ${meta.badgeClass}`}>{meta.label}</span>
}

export function ClaimStatusBadge({ status }: { status: ClaimStatus }) {
  const meta = CLAIM_STATUS_META[status]
  return <span className={`${base} ${meta.badgeClass}`}>{meta.label}</span>
}
