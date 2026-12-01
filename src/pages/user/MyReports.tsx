import { ClipboardList } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function MyReports() {
  return (
    <PlaceholderPage
      title="My Reports"
      description="All of your lost and found reports in one place, with their current statuses. You can manage your own reports and mark them resolved or returned when permitted."
      phase="Phase 4"
      icon={ClipboardList}
    />
  )
}
