import { LayoutDashboard } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function Dashboard() {
  return (
    <PlaceholderPage
      title="User Dashboard"
      description="Your personal overview: total lost reports, total found reports, active and resolved reports, and pending and approved claims — all counted from your real database records, plus recent notifications. The report and claim sections arrive with their phases; the dashboard shell is completed in Phase 5."
      phase="Phase 5"
      icon={LayoutDashboard}
    />
  )
}
