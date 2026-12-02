import {
  CheckCircle2,
  HandHeart,
  RefreshCw,
  ShieldCheck,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { formatDateTime, formatRelativeTime } from '../../lib/format'
import type { Notification, NotificationType } from '../../types/database'

const TYPE_META: Record<NotificationType, { icon: LucideIcon; chipClass: string }> = {
  claim_submitted: { icon: HandHeart, chipClass: 'bg-amber/15 text-amber-600' },
  claim_approved: { icon: CheckCircle2, chipClass: 'bg-success-light text-success-dark' },
  claim_rejected: { icon: XCircle, chipClass: 'bg-red-100 text-red-700' },
  report_status: { icon: RefreshCw, chipClass: 'bg-teal/10 text-teal-dark dark:text-teal' },
  admin_action: { icon: ShieldCheck, chipClass: 'bg-navy/10 text-navy dark:text-slate-100' },
}

interface NotificationItemProps {
  notification: Notification
  /** Called when the item is clicked, before navigation. */
  onMarkRead?: (notification: Notification) => void
}

/**
 * One notification row. Clicking marks it read and, when it is about a
 * specific report, opens that item's detail page.
 */
export function NotificationItem({
  notification,
  onMarkRead,
}: NotificationItemProps) {
  const navigate = useNavigate()
  const meta = TYPE_META[notification.notification_type] ?? TYPE_META.admin_action
  const Icon = meta.icon

  const handleClick = () => {
    onMarkRead?.(notification)
    if (notification.related_report_id) {
      navigate(`/items/${notification.related_report_id}`)
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`flex w-full items-start gap-3.5 rounded-2xl border px-4 py-3.5 text-left shadow-sm transition-colors ${
        notification.is_read
          ? 'border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 hover:bg-navy/[0.02]'
          : 'border-teal/30 bg-teal/[0.06] hover:bg-teal/10'
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${meta.chipClass}`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-3">
          <span className="text-sm font-semibold text-navy dark:text-slate-100">
            {notification.title}
          </span>
          <span
            className="shrink-0 text-xs text-slate-text/60"
            title={formatDateTime(notification.created_at)}
          >
            {formatRelativeTime(notification.created_at)}
          </span>
        </span>
        <span className="mt-0.5 block text-sm leading-6 text-slate-text/85">
          {notification.message}
        </span>
      </span>
      {!notification.is_read && (
        <span
          className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-teal"
          aria-label="Unread"
        />
      )}
    </button>
  )
}
