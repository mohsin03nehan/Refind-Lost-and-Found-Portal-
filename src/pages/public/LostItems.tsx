import { PackageSearch } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function LostItems() {
  return (
    <PlaceholderPage
      title="Lost Items"
      description="All reports from people who have lost a belonging, with search and filters. If you found something listed here, you can help its owner recover it."
      phase="Phase 4"
      icon={PackageSearch}
    />
  )
}
