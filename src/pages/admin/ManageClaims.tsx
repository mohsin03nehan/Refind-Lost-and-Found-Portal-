import { ShieldCheck } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function ManageClaims() {
  return (
    <PlaceholderPage
      title="Manage Claims"
      description="The admin claim desk: review every submitted claim with its private verification details, then approve, reject or complete it. Only administrators can operate claims — finders and claimants can view status but cannot change it."
      phase="Phase 6"
      icon={ShieldCheck}
    />
  )
}
