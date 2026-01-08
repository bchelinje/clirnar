'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore'
import toast from 'react-hot-toast'

interface Notification {
  id: string
  userId: string
  type: 'job_accepted' | 'job_completed' | 'payment_received' | 'new_review' | 'referral_reward' | 'message' | 'reminder'
  title: string
  message: string
  read: boolean
  createdAt: Date
  relatedId?: string
}

interface NotificationsDrawerProps {
  isOpen: boolean
  onClose: () => void
}

export default function NotificationsDrawer({ isOpen, onClose }: NotificationsDrawerProps) {
  const { userData } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userData) return

    // Subscribe to notifications
    const notificationsQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', userData.id),
      orderBy('createdAt', 'desc')
    )

    const unsubscribe = onSnapshot(
      notificationsQuery,
      (snapshot) => {
        const notifs = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
        })) as Notification[]

        setNotifications(notifs)
        setLoading(false)
      },
      (error) => {
        console.error('Error fetching notifications:', error)
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [userData])

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        read: true,
      })
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }

  const handleMarkAllAsRead = async () => {
    try {
      const unreadNotifs = notifications.filter((n) => !n.read)
      await Promise.all(
        unreadNotifs.map((notif) =>
          updateDoc(doc(db, 'notifications', notif.id), {
            read: true,
          })
        )
      )
      toast.success('All notifications marked as read')
    } catch (error) {
      console.error('Error marking all as read:', error)
      toast.error('Failed to mark all as read')
    }
  }

  const handleDelete = async (notificationId: string) => {
    try {
      await deleteDoc(doc(db, 'notifications', notificationId))
      toast.success('Notification deleted')
    } catch (error) {
      console.error('Error deleting notification:', error)
      toast.error('Failed to delete notification')
    }
  }

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'job_accepted':
        return '💼'
      case 'job_completed':
        return '✅'
      case 'payment_received':
        return '💰'
      case 'new_review':
        return '⭐'
      case 'referral_reward':
        return '🎁'
      case 'message':
        return '💬'
      case 'reminder':
        return '⏰'
      default:
        return '🔔'
    }
  }

  const getNotificationGradient = (type: Notification['type']) => {
    switch (type) {
      case 'job_accepted':
      case 'job_completed':
        return 'from-teal-50 to-cyan-50'
      case 'payment_received':
        return 'from-emerald-50 to-green-50'
      case 'new_review':
        return 'from-amber-50 to-yellow-50'
      case 'referral_reward':
        return 'from-purple-50 to-indigo-50'
      case 'message':
        return 'from-cyan-50 to-rose-50'
      case 'reminder':
        return 'from-orange-50 to-amber-50'
      default:
        return 'from-gray-50 to-slate-50'
    }
  }

  const getTimeAgo = (date: Date) => {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours}h ago`
    const diffDays = Math.floor(diffHours / 24)
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString('en-GB')
  }

  const unreadCount = notifications.filter((n) => !n.read).length

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed top-0 right-0 h-full w-full sm:w-[500px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-out overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-teal-100 bg-gradient-to-r from-teal-50 to-cyan-50 flex-shrink-0">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                Notifications
              </h2>
              {unreadCount > 0 && (
                <p className="text-sm text-gray-600 mt-1 font-medium flex items-center gap-2">
                  <span className="w-2 h-2 bg-teal-600 rounded-full animate-pulse"></span>
                  {unreadCount} unread
                </p>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-teal-100 rounded-full transition-colors"
            >
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="w-full px-4 py-2 bg-gradient-to-r from-teal-600 to-cyan-600 text-white font-semibold rounded-lg hover:shadow-lg transition-all"
            >
              Mark all as read
            </button>
          )}
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin h-8 w-8 border-4 border-teal-600 border-t-transparent rounded-full" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-16 text-center">
              <div className="w-24 h-24 bg-gradient-to-br from-teal-100 to-cyan-100 rounded-full flex items-center justify-center text-5xl mx-auto mb-4 shadow-md">
                🔔
              </div>
              <p className="text-gray-500 font-medium text-lg">No notifications yet</p>
              <p className="text-gray-400 text-sm mt-2">We'll notify you when something important happens</p>
            </div>
          ) : (
            <div className="divide-y divide-teal-100">
              {notifications.map((notification) => {
                const gradient = getNotificationGradient(notification.type)

                return (
                  <div
                    key={notification.id}
                    className={`p-5 hover:bg-gradient-to-r hover:from-teal-50/50 hover:to-cyan-50/50 transition-all ${
                      !notification.read ? `bg-gradient-to-r ${gradient} border-l-4 border-teal-500` : ''
                    }`}
                  >
                    <div className="flex gap-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-teal-100 to-cyan-100 rounded-xl flex items-center justify-center text-2xl shadow-md">
                        {getNotificationIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-2 gap-3">
                          <h3 className="font-bold text-gray-900 font-display flex items-center gap-2">
                            {notification.title}
                            {!notification.read && (
                              <span className="w-2 h-2 bg-teal-600 rounded-full"></span>
                            )}
                          </h3>
                          <span className="text-xs text-gray-500 font-medium whitespace-nowrap">
                            {getTimeAgo(notification.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700 mb-3 leading-relaxed">{notification.message}</p>
                        <div className="flex gap-3">
                          {!notification.read && (
                            <button
                              onClick={() => handleMarkAsRead(notification.id)}
                              className="text-xs text-teal-600 font-semibold hover:text-teal-700 transition-colors flex items-center gap-1"
                            >
                              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                              Mark as read
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(notification.id)}
                            className="text-xs text-red-600 font-semibold hover:text-red-700 transition-colors flex items-center gap-1"
                          >
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
