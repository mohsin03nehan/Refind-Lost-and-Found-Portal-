import { LayoutGrid } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function BrowseItems() {
  return (
    <PlaceholderPage
      title="Browse Items"
      description="Browse all active lost and found reports with search, category, location, date and status filters — all loaded live from Supabase, with responsive item cards."
      phase="Phase 4"
      icon={LayoutGrid}
    />
  )
}
