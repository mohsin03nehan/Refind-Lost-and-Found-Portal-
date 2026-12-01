import { LayoutDashboard } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function AdminDashboard() {
  return (
    <PlaceholderPage
      title="Admin Dashboard"
      description="Platform overview for administrators: total users, total lost reports, total found reports, pending claims, resolved items and recent activity — every number counted from real database records. Admin access is enforced by database roles and RLS, not just this page."
      phase="Phase 6"
      icon={LayoutDashboard}
    />
  )
}
