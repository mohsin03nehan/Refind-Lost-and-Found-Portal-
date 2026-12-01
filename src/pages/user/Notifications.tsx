import { Bell, CheckCheck } from 'lucide-react'
import { NotificationItem } from '../../components/notifications/NotificationItem'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import { useNotifications } from '../../hooks/useNotifications'

/**
 * Notifications (Module 10) — my in-app notifications, created by the
 * database triggers (claims, report status changes, admin actions) and
 * delivered live via Supabase Realtime: a new notification appears here
 * without a page reload while this page is open.
 */
export function Notifications() {
  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
  } = useNotifications()

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Notifications</h1>
          <p className="mt-2 text-sm leading-6 text-slate-text/85 sm:text-base">
            Updates about your claims, your reports and admin actions —
            new ones arrive here in real time.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => void markAllAsRead()}
          disabled={unreadCount === 0}
          className="shrink-0"
        >
          <CheckCheck className="h-4 w-4" />
          Mark all as read
          {unreadCount > 0 && ` (${unreadCount})`}
        </Button>
      </div>

      <div className="mt-6">
        {loading ? (
          <Spinner label="Loading your notifications…" />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            message="You will be notified when someone claims one of your items, when an admin decides on your claim, or when your report status changes."
          />
        ) : (
          <ul className="space-y-3">
            {notifications.map((notification) => (
              <li key={notification.id}>
                <NotificationItem
                  notification={notification}
                  onMarkRead={(n) => void markAsRead(n.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
