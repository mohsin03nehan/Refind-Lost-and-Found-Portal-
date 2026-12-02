import {
  BookOpen,
  Briefcase,
  FileText,
  Gem,
  KeyRound,
  Laptop,
  Package,
  Shirt,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { ClaimStatus, ReportStatus } from '../types/database'

/**
 * The 9 item categories from the project brief. These are REFERENCE
 * labels for navigation/UI only — the real categories are seeded into
 * the Supabase `categories` table in Phase 2 and item data always comes
 * from the database, never from a hardcoded array.
 */
export interface CategoryInfo {
  name: string
  slug: string
  icon: LucideIcon
  blurb: string
}

export const CATEGORIES: CategoryInfo[] = [
  { name: 'Electronics', slug: 'electronics', icon: Laptop, blurb: 'Phones, laptops, chargers and gadgets' },
  { name: 'Documents', slug: 'documents', icon: FileText, blurb: 'ID cards, certificates and papers' },
  { name: 'Wallets and Money', slug: 'wallets-and-money', icon: Wallet, blurb: 'Wallets, cash and bank cards' },
  { name: 'Bags', slug: 'bags', icon: Briefcase, blurb: 'Backpacks, handbags and luggage' },
  { name: 'Keys', slug: 'keys', icon: KeyRound, blurb: 'House, hostel and vehicle keys' },
  { name: 'Clothing', slug: 'clothing', icon: Shirt, blurb: 'Jackets, uniforms and other wear' },
  { name: 'Accessories', slug: 'accessories', icon: Gem, blurb: 'Watches, jewellery, glasses and more' },
  { name: 'Books and Stationery', slug: 'books-and-stationery', icon: BookOpen, blurb: 'Books, notebooks and supplies' },
  { name: 'Other', slug: 'other', icon: Package, blurb: 'Anything that does not fit above' },
]

/** Human-readable labels + badge colour classes for report statuses. */
export const REPORT_STATUS_META: Record<
  ReportStatus,
  { label: string; badgeClass: string }
> = {
  active: { label: 'Active', badgeClass: 'bg-teal/10 text-teal-dark dark:text-teal' },
  claimed: { label: 'Claimed', badgeClass: 'bg-amber/15 text-amber-600' },
  resolved: { label: 'Resolved', badgeClass: 'bg-success-light text-success-dark' },
  returned: { label: 'Returned', badgeClass: 'bg-success-light text-success-dark' },
  removed: { label: 'Removed', badgeClass: 'bg-red-100 text-red-700' },
}

/** Human-readable labels + badge colour classes for claim statuses. */
export const CLAIM_STATUS_META: Record<
  ClaimStatus,
  { label: string; badgeClass: string }
> = {
  pending: { label: 'Pending', badgeClass: 'bg-amber/15 text-amber-600' },
  approved: { label: 'Approved', badgeClass: 'bg-success-light text-success-dark' },
  rejected: { label: 'Rejected', badgeClass: 'bg-red-100 text-red-700' },
  completed: { label: 'Completed', badgeClass: 'bg-navy/10 text-navy dark:text-slate-100' },
}
