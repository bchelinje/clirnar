'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore'
import Link from 'next/link'
import { Job, User } from '@/lib/types'

interface PlatformStats {
  totalUsers: number
  totalCleaners: number
  totalClients: number
  totalJobs: number
  completedJobs: number
  activeJobs: number
  totalRevenue: number
  platformFees: number
  averageJobValue: number
  averageRating: number
}

interface GrowthMetrics {
  newUsersThisWeek: number
  newUsersThisMonth: number
  jobsThisWeek: number
  jobsThisMonth: number
  revenueThisWeek: number
  revenueThisMonth: number
  weekOverWeekGrowth: number
  monthOverMonthGrowth: number
}

interface JobTypeAnalytics {
  type: string
  count: number
  revenue: number
  avgPrice: number
  completionRate: number
}

interface RecentActivity {
  id: string
  type: 'user_signup' | 'job_posted' | 'job_completed' | 'payment_received'
  description: string
  timestamp: Date
  icon: string
}

export default function AdminAnalytics() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [stats, setStats] = useState<PlatformStats>({
    totalUsers: 0,
    totalCleaners: 0,
    totalClients: 0,
    totalJobs: 0,
    completedJobs: 0,
    activeJobs: 0,
    totalRevenue: 0,
    platformFees: 0,
    averageJobValue: 0,
    averageRating: 0,
  })
  const [growth, setGrowth] = useState<GrowthMetrics>({
    newUsersThisWeek: 0,
    newUsersThisMonth: 0,
    jobsThisWeek: 0,
    jobsThisMonth: 0,
    revenueThisWeek: 0,
    revenueThisMonth: 0,
    weekOverWeekGrowth: 0,
    monthOverMonthGrowth: 0,
  })
  const [jobTypeAnalytics, setJobTypeAnalytics] = useState<JobTypeAnalytics[]>([])
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('month')

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'admin') {
      router.push('/')
      return
    }

    fetchAnalytics()
  }, [userData, authLoading, router, timeRange])

  const fetchAnalytics = async () => {
    try {
      // Fetch all users
      const usersSnapshot = await getDocs(collection(db, 'users'))
      const users = usersSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
      })) as User[]

      const cleaners = users.filter((u) => u.role === 'cleaner')
      const clients = users.filter((u) => u.role === 'client')

      // Fetch all jobs
      const jobsSnapshot = await getDocs(collection(db, 'jobs'))
      const jobs = jobsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        requestedDate: doc.data().requestedDate?.toDate() || new Date(),
      })) as Job[]

      const completedJobs = jobs.filter((j) => j.status === 'completed')
      const activeJobs = jobs.filter((j) => j.status === 'accepted' || j.status === 'in_progress')

      // Calculate revenue
      const totalRevenue = completedJobs.reduce((sum, job) => sum + (job.suggestedPrice || 0), 0)
      const platformFees = completedJobs.reduce((sum, job) => sum + (job.platformFee || 0), 0)

      // Calculate average rating
      const ratedJobs = completedJobs.filter((j) => j.rating)
      const averageRating =
        ratedJobs.length > 0
          ? ratedJobs.reduce((sum, job) => sum + (job.rating || 0), 0) / ratedJobs.length
          : 0

      // Set platform stats
      setStats({
        totalUsers: users.length,
        totalCleaners: cleaners.length,
        totalClients: clients.length,
        totalJobs: jobs.length,
        completedJobs: completedJobs.length,
        activeJobs: activeJobs.length,
        totalRevenue,
        platformFees,
        averageJobValue: completedJobs.length > 0 ? totalRevenue / completedJobs.length : 0,
        averageRating,
      })

      // Calculate growth metrics
      const now = new Date()
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)
      const twoMonthsAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)

      const newUsersThisWeek = users.filter((u) => u.createdAt >= weekAgo).length
      const newUsersThisMonth = users.filter((u) => u.createdAt >= monthAgo).length
      const newUsersLastWeek = users.filter(
        (u) => u.createdAt >= twoWeeksAgo && u.createdAt < weekAgo
      ).length
      const newUsersLastMonth = users.filter(
        (u) => u.createdAt >= twoMonthsAgo && u.createdAt < monthAgo
      ).length

      const jobsThisWeek = jobs.filter((j) => j.createdAt >= weekAgo).length
      const jobsThisMonth = jobs.filter((j) => j.createdAt >= monthAgo).length

      const revenueThisWeek = completedJobs
        .filter((j) => j.completedAt && j.completedAt >= weekAgo)
        .reduce((sum, job) => sum + (job.suggestedPrice || 0), 0)

      const revenueThisMonth = completedJobs
        .filter((j) => j.completedAt && j.completedAt >= monthAgo)
        .reduce((sum, job) => sum + (job.suggestedPrice || 0), 0)

      const weekGrowth =
        newUsersLastWeek > 0
          ? ((newUsersThisWeek - newUsersLastWeek) / newUsersLastWeek) * 100
          : 100

      const monthGrowth =
        newUsersLastMonth > 0
          ? ((newUsersThisMonth - newUsersLastMonth) / newUsersLastMonth) * 100
          : 100

      setGrowth({
        newUsersThisWeek,
        newUsersThisMonth,
        jobsThisWeek,
        jobsThisMonth,
        revenueThisWeek,
        revenueThisMonth,
        weekOverWeekGrowth: weekGrowth,
        monthOverMonthGrowth: monthGrowth,
      })

      // Job type analytics
      const jobTypeMap = new Map<string, { count: number; revenue: number; completed: number }>()

      jobs.forEach((job) => {
        const existing = jobTypeMap.get(job.jobType) || { count: 0, revenue: 0, completed: 0 }
        jobTypeMap.set(job.jobType, {
          count: existing.count + 1,
          revenue: existing.revenue + (job.status === 'completed' ? job.suggestedPrice : 0),
          completed: existing.completed + (job.status === 'completed' ? 1 : 0),
        })
      })

      const analytics: JobTypeAnalytics[] = Array.from(jobTypeMap.entries()).map(
        ([type, data]) => ({
          type,
          count: data.count,
          revenue: data.revenue,
          avgPrice: data.completed > 0 ? data.revenue / data.completed : 0,
          completionRate: data.count > 0 ? (data.completed / data.count) * 100 : 0,
        })
      )

      setJobTypeAnalytics(analytics.sort((a, b) => b.revenue - a.revenue))

      // Recent activity
      const activities: RecentActivity[] = []

      // Recent users
      const recentUsers = users
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, 5)

      recentUsers.forEach((user) => {
        activities.push({
          id: `user-${user.id}`,
          type: 'user_signup',
          description: `${user.fullName} signed up as ${user.role}`,
          timestamp: user.createdAt,
          icon: user.role === 'cleaner' ? '🧹' : '👤',
        })
      })

      // Recent jobs
      const recentJobs = jobs
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, 5)

      recentJobs.forEach((job) => {
        if (job.status === 'completed') {
          activities.push({
            id: `job-completed-${job.id}`,
            type: 'job_completed',
            description: `${job.jobType} job completed - £${job.suggestedPrice}`,
            timestamp: job.completedAt || job.createdAt,
            icon: '✅',
          })
        } else if (job.status === 'pending') {
          activities.push({
            id: `job-posted-${job.id}`,
            type: 'job_posted',
            description: `New ${job.jobType} job posted by ${job.clientName}`,
            timestamp: job.createdAt,
            icon: '📝',
          })
        }
      })

      // Sort by timestamp and take top 10
      const sortedActivities = activities
        .sort((a, b) => {
          const timeA = a.timestamp instanceof Date ? a.timestamp.getTime() : new Date(a.timestamp).getTime()
          const timeB = b.timestamp instanceof Date ? b.timestamp.getTime() : new Date(b.timestamp).getTime()
          return timeB - timeA
        })
        .slice(0, 10)

      setRecentActivity(sortedActivities)
    } catch (error) {
      console.error('Error fetching analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white/80 backdrop-blur-md border-b border-teal-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <Link
              href="/admin/dashboard"
              className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-7 h-7 text-white">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
                </svg>
              </div>
              <span className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                Analytics
              </span>
            </Link>
            <div className="flex items-center gap-4">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value as any)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="year">This Year</option>
              </select>
              <Link
                href="/admin/dashboard"
                className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
              >
                ← Dashboard
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Platform Analytics</h1>
          <p className="text-gray-600">Comprehensive insights into platform performance</p>
        </div>

        {/* Key Metrics */}
        <div className="grid md:grid-cols-4 gap-6 mb-12">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-xl shadow-lg text-white">
            <div className="text-sm opacity-90 mb-1">Total Revenue</div>
            <div className="text-4xl font-bold mb-2">£{stats.totalRevenue.toFixed(0)}</div>
            <div className="text-sm opacity-75">Platform fees: £{stats.platformFees.toFixed(0)}</div>
          </div>

          <div className="bg-gradient-to-br from-green-500 to-green-600 p-6 rounded-xl shadow-lg text-white">
            <div className="text-sm opacity-90 mb-1">Total Users</div>
            <div className="text-4xl font-bold mb-2">{stats.totalUsers}</div>
            <div className="text-sm opacity-75">
              {stats.totalCleaners} cleaners, {stats.totalClients} clients
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-6 rounded-xl shadow-lg text-white">
            <div className="text-sm opacity-90 mb-1">Total Jobs</div>
            <div className="text-4xl font-bold mb-2">{stats.totalJobs}</div>
            <div className="text-sm opacity-75">
              {stats.completedJobs} completed, {stats.activeJobs} active
            </div>
          </div>

          <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 p-6 rounded-xl shadow-lg text-white">
            <div className="text-sm opacity-90 mb-1">Average Rating</div>
            <div className="text-4xl font-bold mb-2">{stats.averageRating.toFixed(1)} ⭐</div>
            <div className="text-sm opacity-75">Avg job: £{stats.averageJobValue.toFixed(0)}</div>
          </div>
        </div>

        {/* Growth Metrics */}
        <div className="bg-white rounded-xl shadow-lg p-8 mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Growth Metrics</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <div className="text-sm text-gray-600 mb-2">New Users</div>
              <div className="flex items-baseline gap-3 mb-2">
                <div className="text-3xl font-bold text-gray-900">{growth.newUsersThisMonth}</div>
                <div className="text-sm text-gray-500">this month</div>
              </div>
              <div className="text-sm text-gray-500">{growth.newUsersThisWeek} this week</div>
              <div
                className={`text-sm font-semibold mt-2 ${
                  growth.monthOverMonthGrowth >= 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {growth.monthOverMonthGrowth >= 0 ? '↑' : '↓'}{' '}
                {Math.abs(growth.monthOverMonthGrowth).toFixed(1)}% MoM
              </div>
            </div>

            <div>
              <div className="text-sm text-gray-600 mb-2">New Jobs</div>
              <div className="flex items-baseline gap-3 mb-2">
                <div className="text-3xl font-bold text-gray-900">{growth.jobsThisMonth}</div>
                <div className="text-sm text-gray-500">this month</div>
              </div>
              <div className="text-sm text-gray-500">{growth.jobsThisWeek} this week</div>
            </div>

            <div>
              <div className="text-sm text-gray-600 mb-2">Revenue</div>
              <div className="flex items-baseline gap-3 mb-2">
                <div className="text-3xl font-bold text-gray-900">
                  £{growth.revenueThisMonth.toFixed(0)}
                </div>
                <div className="text-sm text-gray-500">this month</div>
              </div>
              <div className="text-sm text-gray-500">£{growth.revenueThisWeek.toFixed(0)} this week</div>
            </div>
          </div>
        </div>

        {/* Job Type Analytics */}
        <div className="bg-white rounded-xl shadow-lg p-8 mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Job Type Performance</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Job Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Total Jobs
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Revenue
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Avg Price
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Completion Rate
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {jobTypeAnalytics.map((analytics) => (
                  <tr key={analytics.type} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900 capitalize">
                      {analytics.type}
                    </td>
                    <td className="px-6 py-4 text-gray-600">{analytics.count}</td>
                    <td className="px-6 py-4 text-gray-900 font-semibold">
                      £{analytics.revenue.toFixed(0)}
                    </td>
                    <td className="px-6 py-4 text-gray-600">£{analytics.avgPrice.toFixed(0)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden max-w-[100px]">
                          <div
                            className="h-full bg-teal-500"
                            style={{ width: `${analytics.completionRate}%` }}
                          ></div>
                        </div>
                        <span className="text-sm text-gray-600">
                          {analytics.completionRate.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Recent Activity</h2>
          <div className="space-y-4">
            {recentActivity.map((activity) => (
              <div
                key={activity.id}
                className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
              >
                <div className="text-3xl">{activity.icon}</div>
                <div className="flex-1">
                  <div className="font-medium text-gray-900">{activity.description}</div>
                  <div className="text-sm text-gray-500">
                    {activity.timestamp.toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
