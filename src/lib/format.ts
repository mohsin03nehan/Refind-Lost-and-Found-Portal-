/** Small date formatting helpers shared by item cards / pages. */

/** Format an ISO date column (yyyy-mm-dd) without timezone shifting. */
export function formatItemDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`)
  return Number.isNaN(d.getTime())
    ? isoDate
    : d.toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
}

/** Format a timestamptz (created_at / updated_at). */
export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
}

/** "December 2026" — used for "Member since" on item detail pages. */
export function formatMonthYear(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

/** Today's date as yyyy-mm-dd in local time (for date-input max). */
export function todayInputValue(): string {
  const now = new Date()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${mm}-${dd}`
}
