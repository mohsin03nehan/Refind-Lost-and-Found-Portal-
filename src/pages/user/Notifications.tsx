import { Bell } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function Notifications() {
  return (
    <PlaceholderPage
      title="Notifications"
      description="In-app notifications when a claim is submitted for your found item, your claim is approved or rejected, or your report status changes — delivered in real time with Supabase Realtime, no page refresh needed."
      phase="Phase 5"
      icon={Bell}
    />
  )
}
