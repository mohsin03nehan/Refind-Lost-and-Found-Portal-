import { HandHeart } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function FoundItems() {
  return (
    <PlaceholderPage
      title="Found Items"
      description="All reports of items that someone has found and is keeping safe. Think one of them is yours? Open it and submit a claim with private proof of ownership."
      phase="Phase 4"
      icon={HandHeart}
    />
  )
}
