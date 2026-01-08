'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore'
import Link from 'next/link'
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

export default function NotificationsPage() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    if (!userData) return

    // Subscribe to notifications
    const notificationsQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', userData.id),
      orderBy('createdAt', 'desc')
    )

    const unsubscribe = onSnapshot(notificationsQuery, (snapshot) => {
      const notifs = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
      })) as Notification[]

      setNotifications(notifs)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [userData, authLoading, router])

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

  const getNotificationColor = (type: Notification['type']) => {
    switch (type) {
      case 'job_accepted':
      case 'job_completed':
        return 'fuchsia'
      case 'payment_received':
        return 'emerald'
      case 'new_review':
        return 'amber'
      case 'referral_reward':
        return 'purple'
      case 'message':
        return 'pink'
      case 'reminder':
        return 'orange'
      default:
        return 'gray'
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

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-cyan-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-teal-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  const unreadCount = notifications.filter((n) => !n.read).length

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-cyan-50 to-blue-50">
      <nav className="bg-white/80 backdrop-blur-md border-b border-teal-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            {/* Logo */}
            <Link href="/cleaner/dashboard" className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer">
              <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-7 h-7 text-white">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
                </svg>
              </div>
              <div className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                Clirnar
              </div>
            </Link>

            {/* Right side icons */}
            <div className="flex items-center gap-2">
              {/* Level Badge */}
              {userData?.role === 'cleaner' && (
                <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-full shadow-md">
                  <svg className="w-5 h-5 text-yellow-900" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  <span className="text-yellow-900 font-bold text-sm">
                    {userData?.cleanerProfile?.level?.toUpperCase() || 'BRONZE'}
                  </span>
                </div>
              )}

              {/* Referral */}
              <Link
                href="/dashboard/referrals"
                className="p-3 hover:bg-teal-50 rounded-full transition-colors relative group"
                title="Referrals"
              >
                <svg className="w-6 h-6 text-teal-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z" />
                </svg>
                <div className="absolute -top-1 -right-1 w-5 h-5 bg-cyan-500 text-white text-xs rounded-full flex items-center justify-center font-bold shadow-lg">
                  {userData?.totalCredits || 0}
                </div>
              </Link>

              {/* Notifications */}
              <Link
                href="/dashboard/notifications"
                className="p-3 hover:bg-teal-50 rounded-full transition-colors relative group"
                title="Notifications"
              >
                <svg className="w-6 h-6 text-teal-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                </svg>
                <div className="absolute -top-1 -right-1 w-2 h-2 bg-cyan-500 rounded-full animate-pulse shadow-lg"></div>
              </Link>

              {/* Profile/Settings */}
              <Link
                href="/dashboard/profile"
                className="flex items-center gap-2 px-3 py-2 hover:bg-teal-50 rounded-full transition-colors"
                title="Profile & Settings"
              >
                <div className="w-8 h-8 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg">
                  {userData?.fullName?.charAt(0).toUpperCase() || 'U'}
                </div>
                <svg className="w-4 h-4 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border-2 border-teal-100 overflow-hidden">
          <div className="p-6 border-b-2 border-teal-100 flex justify-between items-center bg-gradient-to-r from-teal-50 to-cyan-50">
            <div>
              <h1 className="text-3xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">Notifications</h1>
              {unreadCount > 0 && (
                <p className="text-sm text-gray-600 mt-1 font-medium flex items-center gap-2">
                  <span className="w-2 h-2 bg-teal-600 rounded-full animate-pulse"></span>
                  {unreadCount} unread
                </p>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="px-4 py-2 bg-gradient-to-r from-teal-600 to-cyan-600 text-white font-semibold rounded-lg hover:shadow-lg transition-all"
              >
                Mark all as read
              </button>
            )}
          </div>

          <div className="divide-y divide-teal-100">
            {notifications.length === 0 ? (
              <div className="p-16 text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-teal-100 to-cyan-100 rounded-full flex items-center justify-center text-5xl mx-auto mb-4 shadow-md">
                  🔔
                </div>
                <p className="text-gray-500 font-medium text-lg">No notifications yet</p>
                <p className="text-gray-400 text-sm mt-2">We'll notify you when something important happens</p>
              </div>
            ) : (
              notifications.map((notification) => {
                const color = getNotificationColor(notification.type)
                const gradient = getNotificationGradient(notification.type)

                return (
                  <div
                    key={notification.id}
                    className={`p-5 hover:bg-gradient-to-r hover:from-teal-50/50 hover:to-cyan-50/50 transition-all ${
                      !notification.read ? `bg-gradient-to-r ${gradient} border-l-4 border-teal-500` : ''
                    }`}
                  >
                    <div className="flex gap-4">
                      <div className={`flex-shrink-0 w-14 h-14 bg-gradient-to-br from-${color}-100 to-${color}-200 rounded-xl flex items-center justify-center text-2xl shadow-md`}>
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
              })
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
