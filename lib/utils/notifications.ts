/**
 * Push Notification Utilities
 * Handles browser push notifications for real-time alerts
 */

export interface NotificationPayload {
  title: string
  body: string
  icon?: string
  badge?: string
  tag?: string
  data?: Record<string, unknown>
  actions?: NotificationAction[]
}

/**
 * Request notification permission from the user
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) {
    console.warn('This browser does not support notifications')
    return 'denied'
  }

  if (Notification.permission === 'granted') {
    return 'granted'
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission()
    return permission
  }

  return Notification.permission
}

/**
 * Check if notifications are enabled
 */
export function areNotificationsEnabled(): boolean {
  return 'Notification' in window && Notification.permission === 'granted'
}

/**
 * Send a browser notification
 */
export function sendBrowserNotification(payload: NotificationPayload): void {
  if (!areNotificationsEnabled()) {
    console.warn('Notifications are not enabled')
    return
  }

  const options: NotificationOptions = {
    body: payload.body,
    icon: payload.icon || '/icons/icon-192x192.png',
    badge: payload.badge || '/icons/badge-72x72.png',
    tag: payload.tag,
    data: payload.data,
    requireInteraction: false,
    vibrate: [200, 100, 200],
  }

  if (payload.actions && payload.actions.length > 0) {
    options.actions = payload.actions
  }

  const notification = new Notification(payload.title, options)

  // Handle notification click
  notification.onclick = () => {
    window.focus()
    notification.close()

    // Navigate to relevant page based on data
    if (payload.data?.url) {
      window.location.href = payload.data.url as string
    }
  }
}

/**
 * Show job notification
 */
export function notifyNewJob(jobType: string, location: string, price: number): void {
  sendBrowserNotification({
    title: '🧹 New Job Available!',
    body: `${jobType} cleaning in ${location} - £${price.toFixed(2)}`,
    tag: 'new-job',
    data: {
      type: 'new_job',
      url: '/cleaner/available-jobs',
    },
    actions: [
      { action: 'view', title: 'View Job' },
      { action: 'dismiss', title: 'Dismiss' },
    ],
  })
}

/**
 * Show job accepted notification
 */
export function notifyJobAccepted(cleanerName: string, jobType: string): void {
  sendBrowserNotification({
    title: '✅ Job Accepted!',
    body: `${cleanerName} has accepted your ${jobType} cleaning job`,
    tag: 'job-accepted',
    data: {
      type: 'job_accepted',
      url: '/client/dashboard',
    },
  })
}

/**
 * Show job completed notification
 */
export function notifyJobCompleted(jobType: string): void {
  sendBrowserNotification({
    title: '🎉 Job Completed!',
    body: `Your ${jobType} cleaning job is complete. Please rate your experience.`,
    tag: 'job-completed',
    data: {
      type: 'job_completed',
      url: '/dashboard/jobs',
    },
  })
}

/**
 * Show payment received notification
 */
export function notifyPaymentReceived(amount: number): void {
  sendBrowserNotification({
    title: '💰 Payment Received!',
    body: `You've received £${amount.toFixed(2)} for your completed job`,
    tag: 'payment-received',
    data: {
      type: 'payment_received',
      url: '/cleaner/dashboard',
    },
  })
}

/**
 * Show reminder notification
 */
export function notifyJobReminder(jobType: string, timeUntil: string): void {
  sendBrowserNotification({
    title: '⏰ Upcoming Job Reminder',
    body: `Your ${jobType} cleaning job starts in ${timeUntil}`,
    tag: 'job-reminder',
    data: {
      type: 'job_reminder',
      url: '/dashboard/jobs',
    },
  })
}

/**
 * Show message notification
 */
export function notifyNewMessage(senderName: string, preview: string): void {
  sendBrowserNotification({
    title: `💬 New message from ${senderName}`,
    body: preview,
    tag: 'new-message',
    data: {
      type: 'new_message',
      url: '/dashboard/messages',
    },
  })
}

/**
 * Store notification preference in localStorage
 */
export function setNotificationPreference(enabled: boolean): void {
  localStorage.setItem('notifications_enabled', enabled.toString())
}

/**
 * Get notification preference from localStorage
 */
export function getNotificationPreference(): boolean {
  const preference = localStorage.getItem('notifications_enabled')
  return preference === 'true' || preference === null // Default to true
}

/**
 * Initialize notifications (request permission and set up listeners)
 */
export async function initializeNotifications(): Promise<boolean> {
  const userPreference = getNotificationPreference()

  if (!userPreference) {
    return false
  }

  const permission = await requestNotificationPermission()

  if (permission === 'granted') {
    console.log('Notifications enabled')
    return true
  }

  if (permission === 'denied') {
    setNotificationPreference(false)
    console.log('Notifications denied by user')
  }

  return false
}
