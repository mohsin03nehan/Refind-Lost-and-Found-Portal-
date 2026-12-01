import { FileSearch } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function ItemDetails() {
  const { id } = useParams<{ id: string }>()
  return (
    <PlaceholderPage
      title="Item Details"
      description={`Full details for report ${id ?? ''} — photo, description, category, date, general location and status, plus a "Submit a Claim" action where appropriate. Private identifying details are never shown on this public page.`}
      phase="Phase 4"
      icon={FileSearch}
    />
  )
}
