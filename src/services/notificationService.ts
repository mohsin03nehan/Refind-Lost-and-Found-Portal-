import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '../lib/supabaseClient'
import type { Notification } from '../types/database'

/**
 * Notification service (Phase 5).
 *
 * Notifications are created ONLY by the database triggers in migration
 * 005 — there is deliberately no "create notification" function here,
 * and RLS gives users no insert policy, so a notification can never be
 * forged from the frontend. Users can read and mark-read only their own
 * rows (RLS-enforced).
 */

/** My notifications, newest first. */
export async function getNotifications(
  userId: string,
  limit = 50,
): Promise<Notification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select(
      'id, user_id, title, message, notification_type, related_report_id, related_claim_id, is_read, created_at',
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) {
    throw new Error('Could not load your notifications. Please try again.')
  }
  return (data ?? []) as Notification[]
}

/** How many of my notifications are still unread. */
export async function getUnreadCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false)
  if (error) {
    throw new Error('Could not count your notifications. Please try again.')
  }
  return count ?? 0
}

/** Mark one of my notifications as read (RLS: own rows only). */
export async function markAsRead(notificationId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
  if (error) {
    throw new Error('Could not update the notification. Please try again.')
  }
}

/** Mark all of my unread notifications as read. */
export async function markAllAsRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false)
  if (error) {
    throw new Error('Could not update your notifications. Please try again.')
  }
}

// Unique channel suffix per subscription so several hook instances
// (Navbar, dashboard sidebar, Notifications page) can coexist.
let channelSeq = 0

/**
 * Subscribe to NEW notifications for this user via Supabase Realtime
 * (the `notifications` table is in the supabase_realtime publication,
 * migration 005; RLS still applies to streamed rows). Returns an
 * unsubscribe function. If Realtime is unavailable for any reason this
 * degrades gracefully to a no-op — the list simply refreshes on the
 * next page load instead of crashing.
 */
export function subscribeToNotifications(
  userId: string,
  onInsert: (notification: Notification) => void,
): () => void {
  let channel: RealtimeChannel | null = null
  try {
    channelSeq += 1
    channel = supabase
      .channel(`notifications:${userId}:${channelSeq}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          onInsert(payload.new as unknown as Notification)
        },
      )
      .subscribe()
  } catch {
    return () => {}
  }

  const subscribed = channel
  return () => {
    if (subscribed) void supabase.removeChannel(subscribed)
  }
}
