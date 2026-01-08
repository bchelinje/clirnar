'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/hooks/useAuth'
import { db, auth } from '@/lib/firebase/config'
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { Job } from '@/lib/types'
import toast from 'react-hot-toast'
import JobDetailsModal from '@/components/JobDetailsModal'
import NotificationsDrawer from '@/components/NotificationsDrawer'
import { formatJobType } from '@/lib/utils/formatters'

export default function CleanerDashboard() {
  const router = useRouter()
  const { userData, loading } = useAuth()
  const [jobs, setJobs] = useState<Job[]>([])
  const [loadingJobs, setLoadingJobs] = useState(true)
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [currentPage, setCurrentPage] = useState(0)
  const jobsPerPage = 6

  useEffect(() => {
    if (!loading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'cleaner') {
      router.push('/')
      return
    }

    if (!userData?.id) return

    // Subscribe to cleaner's jobs
    const q = query(
      collection(db, 'jobs'),
      where('cleanerId', '==', userData.id),
      orderBy('createdAt', 'desc')
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const jobsData = snapshot.docs.map((doc) => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          requestedDate: data.requestedDate?.toDate() || new Date(),
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        } as Job
      })
      setJobs(jobsData)
      setLoadingJobs(false)
    })

    return () => unsubscribe()
  }, [userData, loading, router])

  const handleLogout = async () => {
    try {
      await signOut(auth)
      toast.success('Logged out successfully')
      router.push('/')
    } catch (error) {
      toast.error('Failed to logout')
    }
  }

  if (loading || loadingJobs) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  const acceptedJobs = jobs.filter((j) => j.status === 'accepted')
  const inProgressJobs = jobs.filter((j) => j.status === 'in_progress')
  const completedJobs = jobs.filter((j) => j.status === 'completed')

  // Calculate total earnings
  const totalEarnings = completedJobs.reduce((sum, job) => sum + job.suggestedPrice, 0)

  // Pagination
  const startIndex = currentPage * jobsPerPage
  const endIndex = startIndex + jobsPerPage
  const paginatedJobs = jobs.slice(startIndex, endIndex)
  const totalPages = Math.ceil(jobs.length / jobsPerPage)

  const handleViewDetails = (job: Job) => {
    setSelectedJob(job)
    setIsModalOpen(true)
  }

  return (
    <div className="min-h-screen bg-white">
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
              <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-full shadow-md">
                <svg className="w-5 h-5 text-yellow-900" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span className="text-yellow-900 font-bold text-sm">
                  {userData?.cleanerProfile?.level?.toUpperCase() || 'BRONZE'}
                </span>
              </div>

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
              <button
                onClick={() => setIsNotificationsOpen(true)}
                className="p-3 hover:bg-teal-50 rounded-full transition-colors relative group"
                title="Notifications"
              >
                <svg className="w-6 h-6 text-teal-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                </svg>
                <div className="absolute -top-1 -right-1 w-2 h-2 bg-cyan-500 rounded-full animate-pulse shadow-lg"></div>
              </button>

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

              {/* Logout */}
              <button
                onClick={handleLogout}
                className="p-3 hover:bg-red-50 rounded-full transition-colors group"
                title="Logout"
              >
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">Cleaner Dashboard</h1>
            <p className="text-gray-600 mt-2 font-medium">Manage your cleaning jobs</p>
          </div>
          <Link
            href="/cleaner/available-jobs"
            className="bg-gradient-to-r from-teal-600 to-cyan-600 text-white px-6 py-3 rounded-xl font-bold font-display hover:shadow-2xl hover:scale-105 transition-all inline-flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
            </svg>
            Browse Available Jobs
          </Link>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-teal-100 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-gray-600 text-sm font-semibold">Accepted Jobs</div>
                <div className="text-4xl font-bold font-display bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent mt-2">{acceptedJobs.length}</div>
              </div>
              <div className="w-14 h-14 bg-gradient-to-br from-amber-100 to-orange-100 rounded-2xl flex items-center justify-center text-3xl shadow-lg">
                📋
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-teal-100 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-gray-600 text-sm font-semibold">In Progress</div>
                <div className="text-4xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent mt-2">{inProgressJobs.length}</div>
              </div>
              <div className="w-14 h-14 bg-gradient-to-br from-teal-100 to-cyan-100 rounded-2xl flex items-center justify-center text-3xl shadow-lg">
                ⚡
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-teal-100 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-gray-600 text-sm font-semibold">Completed</div>
                <div className="text-4xl font-bold font-display bg-gradient-to-r from-green-500 to-emerald-500 bg-clip-text text-transparent mt-2">{completedJobs.length}</div>
              </div>
              <div className="w-14 h-14 bg-gradient-to-br from-green-100 to-emerald-100 rounded-2xl flex items-center justify-center text-3xl shadow-lg">
                ✅
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-teal-100 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-gray-600 text-sm font-semibold">Total Earnings</div>
                <div className="text-4xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent mt-2">£{totalEarnings.toFixed(2)}</div>
              </div>
              <div className="w-14 h-14 bg-gradient-to-br from-teal-100 to-cyan-100 rounded-2xl flex items-center justify-center text-3xl shadow-lg">
                💰
              </div>
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="grid md:grid-cols-5 gap-4 mb-8">
          <Link
            href="/cleaner/training"
            className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-200 hover:shadow-lg transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-3xl">📚</div>
              <svg className="w-5 h-5 text-blue-600 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <div className="font-bold text-gray-900">Training</div>
            <div className="text-sm text-gray-600">Professional courses</div>
          </Link>

          <Link
            href="/cleaner/certificates"
            className="bg-gradient-to-br from-amber-50 to-yellow-50 p-6 rounded-xl border border-amber-200 hover:shadow-lg transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-3xl">🎓</div>
              <svg className="w-5 h-5 text-amber-600 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <div className="font-bold text-gray-900">Certificates</div>
            <div className="text-sm text-gray-600">View your achievements</div>
          </Link>

          <Link
            href="/cleaner/recommendations"
            className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-xl border border-purple-200 hover:shadow-lg transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-3xl">✨</div>
              <svg className="w-5 h-5 text-purple-600 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <div className="font-bold text-gray-900">Recommendations</div>
            <div className="text-sm text-gray-600">Jobs matched for you</div>
          </Link>

          <Link
            href="/rewards"
            className="bg-gradient-to-br from-teal-50 to-cyan-50 p-6 rounded-xl border border-teal-200 hover:shadow-lg transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-3xl">🎁</div>
              <svg className="w-5 h-5 text-teal-600 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <div className="font-bold text-gray-900">Rewards</div>
            <div className="text-sm text-gray-600">Earn points & benefits</div>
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
            <div className="text-sm text-gray-600">Chat with clients</div>
          </Link>
        </div>

        {/* Jobs List */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-3xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
              My Jobs
            </h2>
            {jobs.length > jobsPerPage && (
              <div className="text-sm text-gray-500">
                Showing {startIndex + 1}-{Math.min(endIndex, jobs.length)} of {jobs.length}
              </div>
            )}
          </div>
          {jobs.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg border border-teal-100 p-12 text-center">
              <div className="text-gray-400 text-6xl mb-4">💼</div>
              <p className="text-gray-600 mb-4 text-lg">No jobs accepted yet</p>
              <Link
                href="/cleaner/available-jobs"
                className="text-teal-600 font-bold hover:underline text-lg"
              >
                Browse available jobs →
              </Link>
            </div>
          ) : (
            <>
              <div className="grid md:grid-cols-2 gap-6 mb-6">
                {paginatedJobs.map((job) => (
                <div key={job.id} className="bg-white rounded-2xl shadow-lg border-2 border-teal-100 overflow-hidden hover:shadow-2xl hover:scale-[1.02] transition-all">
                  {/* Card Header */}
                  <div className={`p-4 ${
                    job.status === 'accepted' ? 'bg-gradient-to-r from-amber-50 to-orange-50 border-b-2 border-amber-200' :
                    job.status === 'in_progress' ? 'bg-gradient-to-r from-teal-50 to-cyan-50 border-b-2 border-teal-200' :
                    job.status === 'completed' ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-b-2 border-green-200' :
                    'bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200'
                  }`}>
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold font-display text-xl text-gray-900">
                        {formatJobType(job.jobType)}
                      </h3>
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${
                        job.status === 'accepted' ? 'bg-amber-200 text-amber-900' :
                        job.status === 'in_progress' ? 'bg-teal-200 text-teal-900' :
                        job.status === 'completed' ? 'bg-green-200 text-green-900' :
                        'bg-gray-200 text-gray-900'
                      }`}>
                        {job.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                  </div>

                  {/* Payment Status Banner */}
                  {job.status === 'accepted' && !job.isPaid && (
                    <div className="p-3 bg-amber-50 border-b-2 border-amber-200">
                      <div className="flex items-center gap-2">
                        <svg className="w-5 h-5 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                        </svg>
                        <span className="text-sm font-bold text-amber-900">⏳ Waiting for client payment</span>
                      </div>
                    </div>
                  )}
                  {job.status === 'accepted' && job.isPaid && (
                    <div className="p-3 bg-green-50 border-b-2 border-green-200">
                      <div className="flex items-center gap-2">
                        <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span className="text-sm font-bold text-green-900">✓ Paid - Ready to start</span>
                      </div>
                    </div>
                  )}

                  {/* Card Body */}
                  <div className="p-4 space-y-3">
                    {/* Location */}
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-teal-100 to-cyan-100 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                        <svg className="w-5 h-5 text-teal-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-gray-500 font-semibold">Location</div>
                        <div className="text-sm text-gray-900 font-bold">{job.address}</div>
                      </div>
                    </div>

                    {/* Date & Time */}
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-cyan-100 to-blue-100 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                        <svg className="w-5 h-5 text-cyan-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-gray-500 font-semibold">Date & Time</div>
                        <div className="text-sm text-gray-900 font-bold">
                          {job.requestedDate.toLocaleDateString('en-GB')}
                        </div>
                      </div>
                    </div>

                    {/* Duration */}
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-purple-100 to-teal-100 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                        <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-gray-500 font-semibold">Duration</div>
                        <div className="text-sm text-gray-900 font-bold">{job.estimatedDurationMinutes} minutes</div>
                      </div>
                    </div>

                    {/* Client */}
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-cyan-100 to-teal-100 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                        <svg className="w-5 h-5 text-cyan-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-gray-500 font-semibold">Client</div>
                        <div className="text-sm text-gray-900 font-bold">{job.clientName}</div>
                      </div>
                    </div>

                    {/* Price */}
                    <div className="pt-3 border-t-2 border-teal-100">
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-gray-500 font-semibold">Payment</div>
                        <div className="text-3xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                          £{job.suggestedPrice.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="p-4 bg-gradient-to-r from-teal-50 to-cyan-50 border-t-2 border-teal-100">
                    <button
                      onClick={() => handleViewDetails(job)}
                      className="w-full text-center bg-gradient-to-r from-teal-600 to-cyan-600 text-white py-3 rounded-xl font-bold font-display hover:shadow-lg hover:scale-105 transition-all"
                    >
                      View Details →
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="bg-white rounded-2xl shadow-lg border-2 border-teal-100 p-6 flex items-center justify-center gap-4">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                  disabled={currentPage === 0}
                  className="px-6 py-3 bg-gradient-to-r from-teal-600 to-cyan-600 text-white rounded-xl font-bold font-display hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  ← Previous
                </button>

                <span className="text-gray-700 font-semibold">
                  Page {currentPage + 1} of {totalPages}
                </span>

                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={currentPage >= totalPages - 1}
                  className="px-6 py-3 bg-gradient-to-r from-teal-600 to-cyan-600 text-white rounded-xl font-bold font-display hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  Next →
                </button>
              </div>
            )}
          </>
          )}
        </div>
      </main>

      {/* Job Details Modal */}
      <JobDetailsModal
        job={selectedJob}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        showJobActions={true}
      />

      {/* Notifications Drawer */}
      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />
    </div>
  )
}
