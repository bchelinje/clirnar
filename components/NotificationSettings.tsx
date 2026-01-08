'use client'

import { useState, useEffect } from 'react'
import {
  areNotificationsEnabled,
  requestNotificationPermission,
  setNotificationPreference,
  getNotificationPreference,
  sendBrowserNotification,
} from '@/lib/utils/notifications'
import toast from 'react-hot-toast'

export default function NotificationSettings() {
  const [notificationsEnabled, setNotificationsEnabled] = useState(false)
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission>('default')

  useEffect(() => {
    // Check browser permission status
    if ('Notification' in window) {
      setBrowserPermission(Notification.permission)
    }

    // Check user preference
    setNotificationsEnabled(getNotificationPreference())
  }, [])

  const handleToggleNotifications = async () => {
    if (!notificationsEnabled) {
      // User wants to enable notifications
      const permission = await requestNotificationPermission()

      if (permission === 'granted') {
        setNotificationsEnabled(true)
        setNotificationPreference(true)
        setBrowserPermission('granted')
        toast.success('Notifications enabled!')

        // Send test notification
        sendBrowserNotification({
          title: 'Notifications Enabled!',
          body: 'You\'ll now receive real-time updates for jobs and messages.',
        })
      } else {
        toast.error('Notification permission denied')
      }
    } else {
      // User wants to disable notifications
      setNotificationsEnabled(false)
      setNotificationPreference(false)
      toast.success('Notifications disabled')
    }
  }

  const sendTestNotification = () => {
    if (!areNotificationsEnabled()) {
      toast.error('Please enable notifications first')
      return
    }

    sendBrowserNotification({
      title: 'Test Notification',
      body: 'This is a test notification from Clirnar!',
    })
    toast.success('Test notification sent!')
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4">Push Notifications</h3>

      {/* Browser Support Check */}
      {!('Notification' in window) ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-800">
            Your browser doesn't support notifications. Please use a modern browser like Chrome, Firefox, or Safari.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Main Toggle */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900">Enable Notifications</h4>
              <p className="text-sm text-gray-600 mt-1">
                Get real-time alerts for new jobs, messages, and updates
              </p>
            </div>
            <button
              onClick={handleToggleNotifications}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                notificationsEnabled ? 'bg-teal-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Permission Status */}
          <div className="space-y-3">
            <h4 className="font-semibold text-gray-900 text-sm">Permission Status</h4>
            <div className="flex items-center gap-3">
              <div
                className={`w-3 h-3 rounded-full ${
                  browserPermission === 'granted'
                    ? 'bg-green-500'
                    : browserPermission === 'denied'
                    ? 'bg-red-500'
                    : 'bg-yellow-500'
                }`}
              ></div>
              <span className="text-sm text-gray-700">
                {browserPermission === 'granted'
                  ? 'Notifications allowed'
                  : browserPermission === 'denied'
                  ? 'Notifications blocked'
                  : 'Permission not requested'}
              </span>
            </div>

            {browserPermission === 'denied' && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-sm text-yellow-800">
                  <strong>Notifications are blocked.</strong> To enable them, please update your browser settings:
                </p>
                <ul className="text-sm text-yellow-700 mt-2 ml-4 list-disc">
                  <li>Click the lock icon in the address bar</li>
                  <li>Find "Notifications" in the permissions list</li>
                  <li>Change it to "Allow"</li>
                  <li>Refresh the page</li>
                </ul>
              </div>
            )}
          </div>

          {/* Notification Types */}
          {notificationsEnabled && browserPermission === 'granted' && (
            <div className="space-y-3">
              <h4 className="font-semibold text-gray-900 text-sm">You'll be notified about:</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <span className="text-2xl">🧹</span>
                  <div>
                    <p className="text-sm font-medium text-gray-900">New Jobs</p>
                    <p className="text-xs text-gray-600">When new jobs match your profile</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <span className="text-2xl">💬</span>
                  <div>
                    <p className="text-sm font-medium text-gray-900">New Messages</p>
                    <p className="text-xs text-gray-600">When you receive a new message</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <span className="text-2xl">✅</span>
                  <div>
                    <p className="text-sm font-medium text-gray-900">Job Updates</p>
                    <p className="text-xs text-gray-600">Acceptance, completion, and payment updates</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <span className="text-2xl">⏰</span>
                  <div>
                    <p className="text-sm font-medium text-gray-900">Reminders</p>
                    <p className="text-xs text-gray-600">Upcoming job reminders</p>
                  </div>
                </div>
              </div>

              {/* Test Button */}
              <button
                onClick={sendTestNotification}
                className="w-full py-3 bg-teal-50 text-teal-700 rounded-lg font-semibold hover:bg-teal-100 transition"
              >
                Send Test Notification
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
