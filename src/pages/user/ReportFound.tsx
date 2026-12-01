import { HandHeart } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function ReportFound() {
  return (
    <PlaceholderPage
      title="Report a Found Item"
      description="The found-item form: title, category, description, date found, location (text) and an optional photo. Sensitive ownership clues are kept private so fraudulent claims cannot copy them."
      phase="Phase 4"
      icon={HandHeart}
    />
  )
}
