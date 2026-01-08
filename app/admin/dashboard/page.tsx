'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db, auth } from '@/lib/firebase/config'
import { collection, query, getDocs, orderBy, limit, where, doc, updateDoc, addDoc, deleteDoc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { formatJobType } from '@/lib/utils/formatters'

type TabType = 'overview' | 'jobs' | 'users' | 'requirements' | 'settings'

interface Stats {
  totalJobs: number
  completedJobs: number
  activeCleaners: number
  totalClients: number
  totalEarnings: number
  platformRevenue: number
}

interface Job {
  id: string
  clientName: string
  cleanerName?: string
  jobType: string
  status: string
  suggestedPrice: number
  createdAt: Date
  isPaid?: boolean
  platformFee?: number
  address?: string
}

interface User {
  id: string
  fullName: string
  email: string
  role: 'client' | 'cleaner' | 'admin'
  isActive: boolean
  createdAt: Date
  phoneNumber?: string
  cleanerProfile?: {
    rating: number
    totalJobs: number
    level: string
  }
}

export default function AdminDashboardPage() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const [stats, setStats] = useState<Stats>({
    totalJobs: 0,
    completedJobs: 0,
    activeCleaners: 0,
    totalClients: 0,
    totalEarnings: 0,
    platformRevenue: 0,
  })
  const [allJobs, setAllJobs] = useState<Job[]>([])
  const [recentJobs, setRecentJobs] = useState<Job[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [requirements, setRequirements] = useState<any[]>([])
  const [commissionRate, setCommissionRate] = useState(15)
  const [loading, setLoading] = useState(true)

  // Pagination state
  const [currentJobPage, setCurrentJobPage] = useState(0)
  const [currentUserPage, setCurrentUserPage] = useState(0)
  const [currentReqPage, setCurrentReqPage] = useState(0)
  const itemsPerPage = 15

  // Search state
  const [jobSearch, setJobSearch] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const [reqSearch, setReqSearch] = useState('')

  // Requirements management
  const [newRequirement, setNewRequirement] = useState('')
  const [newReqCategory, setNewReqCategory] = useState('')

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'admin') {
      router.push('/')
      return
    }

    const fetchData = async () => {
      try {
        // Fetch all jobs
        const jobsSnapshot = await getDocs(collection(db, 'jobs'))
        const jobs = jobsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
        })) as Job[]

        const completedJobs = jobs.filter((j) => j.status === 'completed')
        const paidJobs = jobs.filter((j) => j.isPaid)

        // Calculate earnings
        const totalEarnings = paidJobs.reduce((sum, job) => sum + job.suggestedPrice, 0)
        const platformRevenue = completedJobs.reduce((sum, job) => sum + (job.platformFee || job.suggestedPrice * 0.15), 0)

        // Fetch users
        const usersSnapshot = await getDocs(collection(db, 'users'))
        const allUsers = usersSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
        })) as User[]

        const cleaners = allUsers.filter((u) => u.role === 'cleaner')
        const clients = allUsers.filter((u) => u.role === 'client')

        setStats({
          totalJobs: jobs.length,
          completedJobs: completedJobs.length,
          activeCleaners: cleaners.length,
          totalClients: clients.length,
          totalEarnings,
          platformRevenue,
        })

        // Set all jobs and recent jobs
        setAllJobs(jobs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()))
        const recent = jobs
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .slice(0, 10)
        setRecentJobs(recent)

        // Set all users
        setUsers(allUsers.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()))

        // Fetch requirements
        const reqSnapshot = await getDocs(collection(db, 'requirements'))
        const allReqs = reqSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
        }))
        setRequirements(allReqs)
      } catch (error) {
        console.error('Error fetching admin data:', error)
        toast.error('Failed to load dashboard data')
      } finally {
        setLoading(false)
      }
    }

    if (userData) {
      fetchData()
    }
  }, [userData, authLoading, router])

  const handleSuspendUser = async (userId: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, 'users', userId), {
        isActive: !currentStatus,
        updatedAt: new Date(),
      })

      // Update local state
      setUsers(users.map(u => u.id === userId ? { ...u, isActive: !currentStatus } : u))
      toast.success(`User ${!currentStatus ? 'activated' : 'suspended'} successfully`)
    } catch (error) {
      console.error('Error updating user:', error)
      toast.error('Failed to update user status')
    }
  }

  const handleUpdateCommission = async () => {
    try {
      // In a real app, you'd save this to a settings collection
      toast.success(`Commission rate updated to ${commissionRate}%`)
    } catch (error) {
      toast.error('Failed to update commission rate')
    }
  }

  const handleLogout = async () => {
    try {
      await signOut(auth)
      toast.success('Logged out successfully')
      router.push('/')
    } catch (error) {
      toast.error('Failed to logout')
    }
  }

  const handleAddRequirement = async () => {
    if (!newRequirement.trim()) {
      toast.error('Please enter a requirement label')
      return
    }

    try {
      const docRef = await addDoc(collection(db, 'requirements'), {
        label: newRequirement.trim(),
        category: newReqCategory.trim() || null,
        isActive: true,
        createdAt: new Date(),
      })

      setRequirements([...requirements, {
        id: docRef.id,
        label: newRequirement.trim(),
        category: newReqCategory.trim() || null,
        isActive: true,
        createdAt: new Date(),
      }])

      setNewRequirement('')
      setNewReqCategory('')
      toast.success('Requirement added successfully')
    } catch (error) {
      console.error('Error adding requirement:', error)
      toast.error('Failed to add requirement')
    }
  }

  const handleToggleRequirement = async (reqId: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, 'requirements', reqId), {
        isActive: !currentStatus,
      })

      setRequirements(requirements.map(r => r.id === reqId ? { ...r, isActive: !currentStatus } : r))
      toast.success(`Requirement ${!currentStatus ? 'activated' : 'deactivated'}`)
    } catch (error) {
      console.error('Error toggling requirement:', error)
      toast.error('Failed to update requirement')
    }
  }

  const handleDeleteRequirement = async (reqId: string) => {
    if (!confirm('Are you sure you want to delete this requirement?')) return

    try {
      await deleteDoc(doc(db, 'requirements', reqId))
      setRequirements(requirements.filter(r => r.id !== reqId))
      toast.success('Requirement deleted successfully')
    } catch (error) {
      console.error('Error deleting requirement:', error)
      toast.error('Failed to delete requirement')
    }
  }

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-cyan-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-teal-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  // Filter and paginate functions
  const filterJobs = (jobs: Job[]) => {
    if (!jobSearch.trim()) return jobs
    const searchLower = jobSearch.toLowerCase().trim()
    return jobs.filter(j =>
      j.clientName?.toLowerCase() === searchLower ||
      j.cleanerName?.toLowerCase() === searchLower ||
      j.jobType?.toLowerCase() === searchLower ||
      j.status?.toLowerCase() === searchLower ||
      j.address?.toLowerCase() === searchLower
    )
  }

  const filterUsers = (users: User[]) => {
    if (!userSearch.trim()) return users
    const searchLower = userSearch.toLowerCase().trim()
    return users.filter(u =>
      u.fullName?.toLowerCase() === searchLower ||
      u.email?.toLowerCase() === searchLower ||
      u.role?.toLowerCase() === searchLower
    )
  }

  const filterRequirements = (reqs: any[]) => {
    if (!reqSearch.trim()) return reqs
    const searchLower = reqSearch.toLowerCase().trim()
    return reqs.filter(r =>
      r.label?.toLowerCase() === searchLower ||
      r.category?.toLowerCase() === searchLower
    )
  }

  const filteredJobs = filterJobs(allJobs)
  const filteredUsers = filterUsers(users)
  const filteredReqs = filterRequirements(requirements)

  const paginatedJobs = filteredJobs.slice(currentJobPage * itemsPerPage, (currentJobPage + 1) * itemsPerPage)
  const paginatedUsers = filteredUsers.slice(currentUserPage * itemsPerPage, (currentUserPage + 1) * itemsPerPage)
  const paginatedReqs = filteredReqs.slice(currentReqPage * itemsPerPage, (currentReqPage + 1) * itemsPerPage)

  const jobPages = Math.ceil(filteredJobs.length / itemsPerPage)
  const userPages = Math.ceil(filteredUsers.length / itemsPerPage)
  const reqPages = Math.ceil(filteredReqs.length / itemsPerPage)

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-cyan-50 to-blue-50">
      {/* Navigation */}
      <nav className="bg-white/80 backdrop-blur-md shadow-lg border-b border-teal-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-7 h-7 text-white">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
                </svg>
              </div>
              <span className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">Clirnar Admin</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-gray-700 font-semibold">👤 {userData?.fullName}</span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg font-semibold transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Tabs */}
      <div className="bg-white border-b border-teal-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-8">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition ${
                activeTab === 'overview'
                  ? 'border-teal-600 text-teal-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-teal-300'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('jobs')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition ${
                activeTab === 'jobs'
                  ? 'border-teal-600 text-teal-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-teal-300'
              }`}
            >
              Jobs
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition ${
                activeTab === 'users'
                  ? 'border-teal-600 text-teal-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-teal-300'
              }`}
            >
              Users
            </button>
            <button
              onClick={() => setActiveTab('requirements')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition ${
                activeTab === 'requirements'
                  ? 'border-teal-600 text-teal-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-teal-300'
              }`}
            >
              Requirements
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition ${
                activeTab === 'settings'
                  ? 'border-teal-600 text-teal-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-teal-300'
              }`}
            >
              Settings
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <>
            <h1 className="text-3xl font-bold text-gray-900 mb-8">Platform Overview</h1>

            {/* Stats Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Total Jobs</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalJobs}</p>
                  </div>
                  <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center text-2xl">
                    💼
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Completed Jobs</p>
                    <p className="text-3xl font-bold text-green-600 mt-2">{stats.completedJobs}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center text-2xl">
                    ✅
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Active Cleaners</p>
                    <p className="text-3xl font-bold text-teal-600 mt-2">{stats.activeCleaners}</p>
                  </div>
                  <div className="w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center text-2xl">
                    👥
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Total Clients</p>
                    <p className="text-3xl font-bold text-cyan-600 mt-2">{stats.totalClients}</p>
                  </div>
                  <div className="w-12 h-12 bg-cyan-100 rounded-lg flex items-center justify-center text-2xl">
                    👤
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm font-medium">Total Earnings</p>
                    <p className="text-3xl font-bold text-green-600 mt-2">£{stats.totalEarnings.toFixed(2)}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center text-2xl">
                    💰
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-teal-600 to-cyan-600 p-6 rounded-xl shadow-md border-2 border-teal-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-teal-100 text-sm font-medium">Platform Revenue</p>
                    <p className="text-3xl font-bold text-white mt-2">£{stats.platformRevenue.toFixed(2)}</p>
                  </div>
                  <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center text-2xl">
                    🎯
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Links */}
            <div className="grid md:grid-cols-4 gap-4 mb-8">
              <Link
                href="/admin/analytics"
                className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-200 hover:shadow-lg transition-all group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="text-3xl">📊</div>
                  <svg className="w-5 h-5 text-blue-600 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
                <div className="font-bold text-gray-900">Analytics</div>
                <div className="text-sm text-gray-600">Platform insights & metrics</div>
              </Link>

              <Link
                href="/admin/promos"
                className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-xl border border-purple-200 hover:shadow-lg transition-all group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="text-3xl">🎟️</div>
                  <svg className="w-5 h-5 text-purple-600 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
                <div className="font-bold text-gray-900">Promo Codes</div>
                <div className="text-sm text-gray-600">Manage promotional campaigns</div>
              </Link>

              <Link
                href="/admin/quality"
                className="bg-gradient-to-br from-teal-50 to-cyan-50 p-6 rounded-xl border border-teal-200 hover:shadow-lg transition-all group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="text-3xl">✅</div>
                  <svg className="w-5 h-5 text-teal-600 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
                <div className="font-bold text-gray-900">Quality Assurance</div>
                <div className="text-sm text-gray-600">Monitor service quality</div>
              </Link>

              <Link
                href="/messages"
                className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-xl border border-green-200 hover:shadow-lg transition-all group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="text-3xl">💬</div>
                  <svg className="w-5 h-5 text-green-600 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
                <div className="font-bold text-gray-900">Messages</div>
                <div className="text-sm text-gray-600">View all conversations</div>
              </Link>
            </div>

            {/* Recent Jobs Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-bold text-gray-800">Recent Jobs</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Job Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cleaner</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {recentJobs.map((job) => (
                      <tr key={job.id} className="hover:bg-gray-50 transition">
                        <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                          {formatJobType(job.jobType)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">{job.clientName}</td>
                        <td className="px-6 py-4 text-sm text-gray-700">{job.cleanerName || '-'}</td>
                        <td className="px-6 py-4 text-sm">
                          <span
                            className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
                              job.status === 'completed'
                                ? 'bg-green-100 text-green-800'
                                : job.status === 'in_progress'
                                ? 'bg-blue-100 text-blue-800'
                                : job.status === 'accepted'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {job.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                          £{job.suggestedPrice.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {job.createdAt.toLocaleDateString('en-GB')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Jobs Tab */}
        {activeTab === 'jobs' && (
          <>
            <div className="flex justify-between items-center mb-8">
              <h1 className="text-3xl font-bold text-gray-900">All Jobs</h1>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="Search by exact match..."
                  value={jobSearch}
                  onChange={(e) => {
                    setJobSearch(e.target.value)
                    setCurrentJobPage(0)
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                />
                <span className="text-sm text-gray-600">
                  {filteredJobs.length} job{filteredJobs.length !== 1 ? 's' : ''}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Job Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cleaner</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Address</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {paginatedJobs.length > 0 ? (
                      paginatedJobs.map((job) => (
                        <tr key={job.id} className="hover:bg-gray-50 transition">
                          <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                            {formatJobType(job.jobType)}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-700">{job.clientName}</td>
                          <td className="px-6 py-4 text-sm text-gray-700">{job.cleanerName || '-'}</td>
                          <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                            {job.address || '-'}
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <span
                              className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
                                job.status === 'completed'
                                  ? 'bg-green-100 text-green-800'
                                  : job.status === 'in_progress'
                                  ? 'bg-teal-100 text-teal-800'
                                  : job.status === 'accepted'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}
                            >
                              {job.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                            £{job.suggestedPrice.toFixed(2)}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">
                            {job.createdAt.toLocaleDateString('en-GB')}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                          No jobs found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination Controls */}
            {jobPages > 1 && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  Showing {currentJobPage * itemsPerPage + 1} to {Math.min((currentJobPage + 1) * itemsPerPage, filteredJobs.length)} of {filteredJobs.length} jobs
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentJobPage(Math.max(0, currentJobPage - 1))}
                    disabled={currentJobPage === 0}
                    className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-gray-600">
                    Page {currentJobPage + 1} of {jobPages}
                  </span>
                  <button
                    onClick={() => setCurrentJobPage(Math.min(jobPages - 1, currentJobPage + 1))}
                    disabled={currentJobPage === jobPages - 1}
                    className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <>
            <div className="flex justify-between items-center mb-8">
              <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="Search by exact match..."
                  value={userSearch}
                  onChange={(e) => {
                    setUserSearch(e.target.value)
                    setCurrentUserPage(0)
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                />
                <span className="text-sm text-gray-600">
                  {filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stats</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Joined</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {paginatedUsers.length > 0 ? (
                      paginatedUsers.map((user) => (
                        <tr key={user.id} className="hover:bg-gray-50 transition">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{user.fullName}</td>
                          <td className="px-6 py-4 text-sm text-gray-700">{user.email}</td>
                          <td className="px-6 py-4 text-sm">
                            <span
                              className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
                                user.role === 'cleaner'
                                  ? 'bg-teal-100 text-teal-800'
                                  : user.role === 'client'
                                  ? 'bg-cyan-100 text-cyan-800'
                                  : 'bg-purple-100 text-purple-800'
                              }`}
                            >
                              {user.role}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <span
                              className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
                                user.isActive
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {user.isActive ? 'Active' : 'Suspended'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-700">
                            {user.role === 'cleaner' && user.cleanerProfile ? (
                              <div className="flex items-center gap-2">
                                <span>⭐ {(user.cleanerProfile.rating || 0).toFixed(1)}</span>
                                <span className="text-gray-400">|</span>
                                <span>{user.cleanerProfile.totalJobs || 0} jobs</span>
                              </div>
                            ) : (
                              '-'
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">
                            {user.createdAt.toLocaleDateString('en-GB')}
                          </td>
                          <td className="px-6 py-4 text-sm">
                            {user.role !== 'admin' && (
                              <button
                                onClick={() => handleSuspendUser(user.id, user.isActive)}
                                className={`font-medium transition ${
                                  user.isActive
                                    ? 'text-red-600 hover:text-red-700'
                                    : 'text-green-600 hover:text-green-700'
                                }`}
                              >
                                {user.isActive ? 'Suspend' : 'Activate'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                          No users found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination Controls */}
            {userPages > 1 && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  Showing {currentUserPage * itemsPerPage + 1} to {Math.min((currentUserPage + 1) * itemsPerPage, filteredUsers.length)} of {filteredUsers.length} users
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentUserPage(Math.max(0, currentUserPage - 1))}
                    disabled={currentUserPage === 0}
                    className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-gray-600">
                    Page {currentUserPage + 1} of {userPages}
                  </span>
                  <button
                    onClick={() => setCurrentUserPage(Math.min(userPages - 1, currentUserPage + 1))}
                    disabled={currentUserPage === userPages - 1}
                    className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Requirements Tab */}
        {activeTab === 'requirements' && (
          <>
            <h1 className="text-3xl font-bold text-gray-900 mb-8">Job Requirements Management</h1>

            {/* Add Requirement Form */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
              <h2 className="text-lg font-bold text-gray-800 mb-4">Add New Requirement</h2>
              <div className="grid md:grid-cols-3 gap-4">
                <input
                  type="text"
                  placeholder="Requirement label (e.g., 'Pet Friendly')"
                  value={newRequirement}
                  onChange={(e) => setNewRequirement(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                />
                <input
                  type="text"
                  placeholder="Category (optional)"
                  value={newReqCategory}
                  onChange={(e) => setNewReqCategory(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                />
                <button
                  onClick={handleAddRequirement}
                  className="bg-gradient-to-r from-teal-600 to-cyan-600 text-white px-6 py-2 rounded-lg font-semibold hover:shadow-lg transition"
                >
                  Add Requirement
                </button>
              </div>
            </div>

            {/* Search Bar */}
            <div className="flex justify-between items-center mb-6">
              <input
                type="text"
                placeholder="Search requirements by exact match..."
                value={reqSearch}
                onChange={(e) => {
                  setReqSearch(e.target.value)
                  setCurrentReqPage(0)
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent w-96"
              />
              <span className="text-sm text-gray-600">
                {filteredReqs.length} requirement{filteredReqs.length !== 1 ? 's' : ''}
              </span>
            </div>

            {/* Requirements Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Label</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {paginatedReqs.length > 0 ? (
                      paginatedReqs.map((req) => (
                        <tr key={req.id} className="hover:bg-gray-50 transition">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{req.label}</td>
                          <td className="px-6 py-4 text-sm text-gray-700">{req.category || '-'}</td>
                          <td className="px-6 py-4 text-sm">
                            <span
                              className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
                                req.isActive
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}
                            >
                              {req.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">
                            {req.createdAt.toLocaleDateString('en-GB')}
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => handleToggleRequirement(req.id, req.isActive)}
                                className={`font-medium transition ${
                                  req.isActive
                                    ? 'text-amber-600 hover:text-amber-700'
                                    : 'text-green-600 hover:text-green-700'
                                }`}
                              >
                                {req.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                              <button
                                onClick={() => handleDeleteRequirement(req.id)}
                                className="font-medium text-red-600 hover:text-red-700 transition"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                          No requirements found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination Controls */}
            {reqPages > 1 && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  Showing {currentReqPage * itemsPerPage + 1} to {Math.min((currentReqPage + 1) * itemsPerPage, filteredReqs.length)} of {filteredReqs.length} requirements
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentReqPage(Math.max(0, currentReqPage - 1))}
                    disabled={currentReqPage === 0}
                    className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-gray-600">
                    Page {currentReqPage + 1} of {reqPages}
                  </span>
                  <button
                    onClick={() => setCurrentReqPage(Math.min(reqPages - 1, currentReqPage + 1))}
                    disabled={currentReqPage === reqPages - 1}
                    className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <>
            <h1 className="text-3xl font-bold text-gray-900 mb-8">Platform Settings</h1>

            <div className="max-w-2xl">
              {/* Commission Settings */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mb-6">
                <h2 className="text-xl font-bold text-gray-800 mb-6">Commission Rate</h2>
                <p className="text-gray-600 mb-6">
                  Set the platform commission percentage charged on completed jobs
                </p>

                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <input
                      type="range"
                      min="5"
                      max="30"
                      value={commissionRate}
                      onChange={(e) => setCommissionRate(parseInt(e.target.value))}
                      className="flex-1"
                    />
                    <div className="w-20 text-center">
                      <span className="text-2xl font-bold text-teal-600">{commissionRate}%</span>
                    </div>
                  </div>

                  <button
                    onClick={handleUpdateCommission}
                    className="bg-gradient-to-r from-teal-600 to-cyan-600 text-white px-6 py-3 rounded-lg font-semibold hover:shadow-lg transition"
                  >
                    Update Commission Rate
                  </button>
                </div>
              </div>

              {/* Platform Stats */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
                <h2 className="text-xl font-bold text-gray-800 mb-6">Platform Statistics</h2>

                <div className="space-y-4">
                  <div className="flex justify-between items-center py-3 border-b border-gray-200">
                    <span className="text-gray-600">Total Revenue</span>
                    <span className="text-xl font-bold text-gray-900">
                      £{stats.platformRevenue.toFixed(2)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center py-3 border-b border-gray-200">
                    <span className="text-gray-600">Total Jobs Posted</span>
                    <span className="text-xl font-bold text-gray-900">{stats.totalJobs}</span>
                  </div>

                  <div className="flex justify-between items-center py-3 border-b border-gray-200">
                    <span className="text-gray-600">Jobs Completed</span>
                    <span className="text-xl font-bold text-green-600">{stats.completedJobs}</span>
                  </div>

                  <div className="flex justify-between items-center py-3 border-b border-gray-200">
                    <span className="text-gray-600">Active Cleaners</span>
                    <span className="text-xl font-bold text-teal-600">{stats.activeCleaners}</span>
                  </div>

                  <div className="flex justify-between items-center py-3">
                    <span className="text-gray-600">Total Clients</span>
                    <span className="text-xl font-bold text-cyan-600">{stats.totalClients}</span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
