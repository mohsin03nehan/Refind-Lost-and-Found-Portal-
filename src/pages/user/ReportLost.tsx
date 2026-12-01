import { PackageSearch } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function ReportLost() {
  return (
    <PlaceholderPage
      title="Report a Lost Item"
      description="The lost-item form: title, category, description, date lost, location (text), an optional photo uploaded to Supabase Storage, and identifying details stored privately in a separate table that the public can never see."
      phase="Phase 4"
      icon={PackageSearch}
    />
  )
}
