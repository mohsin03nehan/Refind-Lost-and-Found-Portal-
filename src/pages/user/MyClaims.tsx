import { FileCheck2 } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function MyClaims() {
  return (
    <PlaceholderPage
      title="My Claims"
      description="Claims you have submitted and their live status — pending, approved, rejected or completed. Claims are reviewed and operated by an admin only, so this page is where you track the decision."
      phase="Phase 5"
      icon={FileCheck2}
    />
  )
}
