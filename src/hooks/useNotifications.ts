import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  getNotifications,
  getUnreadCount,
  markAllAsRead as markAllNotificationsRead,
  markAsRead as markNotificationRead,
  subscribeToNotifications,
} from '../services/notificationService'
import type { Notification } from '../types/database'

interface UseNotificationsResult {
  notifications: Notification[]
  unreadCount: number
  loading: boolean
  markAsRead: (notificationId: string) => Promise<void>
  markAllAsRead: () => Promise<void>
  refresh: () => Promise<void>
}

/**
 * Notifications for the signed-in user (Phase 5): loads the list and
 * the unread count, then keeps both live with a Supabase Realtime
 * subscription — a new notification (e.g. a claim decision made by an
 * admin) appears and bumps the badge without a page reload.
 *
 * The hook is intentionally instantiated in several places (Navbar,
 * dashboard sidebar, Notifications page, Dashboard). Instances stay
 * consistent because the unread count is re-checked on navigation.
 */
export function useNotifications(): UseNotificationsResult {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const userId = user?.id

  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)

  // Mirror of the list so markAsRead can tell whether a row was unread
  // without depending on stale state.
  const notificationsRef = useRef<Notification[]>([])
  useEffect(() => {
    notificationsRef.current = notifications
  }, [notifications])

  const refresh = useCallback(async () => {
    if (!userId) {
      setNotifications([])
      setUnreadCount(0)
      setLoading(false)
      return
    }
    try {
      const [rows, count] = await Promise.all([
        getNotifications(userId),
        getUnreadCount(userId),
      ])
      setNotifications(rows)
      setUnreadCount(count)
    } catch {
      // Keep whatever we already show; a later navigation retries.
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    setLoading(true)
    void refresh()
  }, [refresh])

  // Realtime: prepend new notifications and bump the badge live.
  useEffect(() => {
    if (!userId) return
    const unsubscribe = subscribeToNotifications(userId, (notification) => {
      setNotifications((prev) =>
        prev.some((n) => n.id === notification.id)
          ? prev
          : [notification, ...prev],
      )
      setUnreadCount((count) => count + 1)
    })
    return unsubscribe
  }, [userId])

  // Re-count on navigation so independent instances (e.g. the Navbar
  // badge after "mark all as read" on the Notifications page) converge
  // on the real number without a global store.
  useEffect(() => {
    if (!userId) return
    let active = true
    getUnreadCount(userId)
      .then((count) => {
        if (active) setUnreadCount(count)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [userId, pathname])

  const markAsRead = useCallback(
    async (notificationId: string) => {
      const target = notificationsRef.current.find(
        (n) => n.id === notificationId,
      )
      if (!target || target.is_read) return
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notificationId ? { ...n, is_read: true } : n,
        ),
      )
      setUnreadCount((count) => Math.max(0, count - 1))
      try {
        await markNotificationRead(notificationId)
      } catch {
        void refresh()
      }
    },
    [refresh],
  )

  const markAllAsRead = useCallback(async () => {
    if (!userId) return
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    setUnreadCount(0)
    try {
      await markAllNotificationsRead(userId)
    } catch {
      void refresh()
    }
  }, [userId, refresh])

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    refresh,
  }
}
