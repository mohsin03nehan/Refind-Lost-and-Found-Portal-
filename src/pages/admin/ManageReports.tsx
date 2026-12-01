import { ClipboardList } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function ManageReports() {
  return (
    <PlaceholderPage
      title="Manage Reports"
      description="Review all lost and found reports, and moderate suspicious or inappropriate reports — including removing a report so it no longer appears publicly."
      phase="Phase 6"
      icon={ClipboardList}
    />
  )
}
