'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/hooks/useAuth'
import { db, auth } from '@/lib/firebase/config'
import { collection, query, where, onSnapshot, orderBy, updateDoc, doc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { Job } from '@/lib/types'
import toast from 'react-hot-toast'
import PostJobDrawer from '@/components/PostJobDrawer'
import ClientFeedbackPhotoUpload from '@/components/ClientFeedbackPhotoUpload'
import { formatJobType } from '@/lib/utils/formatters'

export default function ClientDashboard() {
  const router = useRouter()
  const { userData, loading } = useAuth()
  const [jobs, setJobs] = useState<Job[]>([])
  const [loadingJobs, setLoadingJobs] = useState(true)
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [showJobModal, setShowJobModal] = useState(false)
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [showNotificationsSidebar, setShowNotificationsSidebar] = useState(false)
  const [showPostJobDrawer, setShowPostJobDrawer] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [rating, setRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [reviewPhotos, setReviewPhotos] = useState<string[]>([])
  const [currentPage, setCurrentPage] = useState(0)
  const jobsPerPage = 6

  useEffect(() => {
    if (!loading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'client') {
      router.push('/')
      return
    }

    if (!userData?.id) return

    // Subscribe to jobs
    const q = query(
      collection(db, 'jobs'),
      where('clientId', '==', userData.id),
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

  const handleViewJob = (job: Job) => {
    setSelectedJob(job)
    setShowJobModal(true)
  }

  const handleApproveCleaner = async (jobId: string) => {
    setActionLoading(true)
    try {
      await updateDoc(doc(db, 'jobs', jobId), {
        status: 'approved',
        approvedAt: new Date(),
        updatedAt: new Date(),
      })

      toast.success('Cleaner approved! They can start on the scheduled date.')
      setShowJobModal(false)
    } catch (error) {
      console.error('Error approving cleaner:', error)
      toast.error('Failed to approve cleaner')
    } finally {
      setActionLoading(false)
    }
  }

  const handleRejectCleaner = async (jobId: string) => {
    if (!confirm('Are you sure you want to reject this cleaner? The job will go back to pending.')) return

    setActionLoading(true)
    try {
      await updateDoc(doc(db, 'jobs', jobId), {
        status: 'pending',
        cleanerId: null,
        cleanerName: null,
        cleanerEmail: null,
        cleanerPhone: null,
        cleanerProfilePicture: null,
        acceptedAt: null,
        updatedAt: new Date(),
      })

      toast.success('Cleaner rejected. Job is back to pending.')
      setShowJobModal(false)
    } catch (error) {
      console.error('Error rejecting cleaner:', error)
      toast.error('Failed to reject cleaner')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCancelJob = async (jobId: string) => {
    if (!confirm('Are you sure you want to cancel this job?')) return

    setActionLoading(true)
    try {
      await updateDoc(doc(db, 'jobs', jobId), {
        status: 'cancelled',
        cancelledAt: new Date(),
        updatedAt: new Date(),
      })

      toast.success('Job cancelled')
      setShowJobModal(false)
    } catch (error) {
      console.error('Error cancelling job:', error)
      toast.error('Failed to cancel job')
    } finally {
      setActionLoading(false)
    }
  }

  const handleSubmitReview = async () => {
    if (!selectedJob) return

    setActionLoading(true)
    try {
      await updateDoc(doc(db, 'jobs', selectedJob.id), {
        rated: true,
        rating,
        review: reviewText,
        reviewPhotos,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })

      toast.success('Review submitted successfully!')
      setShowReviewModal(false)
      setRating(5)
      setReviewText('')
      setReviewPhotos([])
    } catch (error) {
      console.error('Error submitting review:', error)
      toast.error('Failed to submit review')
    } finally {
      setActionLoading(false)
    }
  }

  const openReviewModal = (job: Job) => {
    setSelectedJob(job)
    setShowJobModal(false)
    setShowReviewModal(true)
  }

  // Computed job filters
  const pendingJobs = jobs.filter(job => job.status === 'pending')
  const awaitingApprovalJobs = jobs.filter(job => job.status === 'pending_approval')
  const activeJobs = jobs.filter(job => job.status === 'approved' || job.status === 'in_progress')
  const completedJobs = jobs.filter(job => job.status === 'completed')

  if (loading || loadingJobs) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-teal-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  // Pagination
  const startIndex = currentPage * jobsPerPage
  const endIndex = startIndex + jobsPerPage
  const paginatedJobs = jobs.slice(startIndex, endIndex)
  const totalPages = Math.ceil(jobs.length / jobsPerPage)

  return (
    <div className="min-h-screen bg-white">
      {/* Sticky Header - Match cleaner portal */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-teal-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            {/* Logo */}
            <Link href="/client/dashboard" className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer">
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
                onClick={() => setShowNotificationsSidebar(true)}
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
        {/* Header with inline Post Job button */}
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">Client Dashboard</h1>
            <p className="text-gray-600 mt-2 font-medium">Manage your cleaning jobs</p>
          </div>
          <button
            onClick={() => setShowPostJobDrawer(true)}
            className="bg-gradient-to-r from-teal-600 to-cyan-600 text-white px-6 py-3 rounded-xl font-bold font-display hover:shadow-2xl hover:scale-105 transition-all inline-flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Post a Job
          </button>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-teal-100 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-gray-600 text-sm font-semibold">Pending Jobs</div>
                <div className="text-4xl font-bold font-display bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent mt-2">
                  {pendingJobs.length}
                </div>
              </div>
              <div className="w-14 h-14 bg-gradient-to-br from-amber-100 to-orange-100 rounded-2xl flex items-center justify-center text-3xl shadow-lg">
                📋
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-purple-100 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-gray-600 text-sm font-semibold">Awaiting Approval</div>
                <div className="text-4xl font-bold font-display bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent mt-2">
                  {awaitingApprovalJobs.length}
                </div>
              </div>
              <div className="w-14 h-14 bg-gradient-to-br from-purple-100 to-pink-100 rounded-2xl flex items-center justify-center text-3xl shadow-lg">
                👤
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-teal-100 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-gray-600 text-sm font-semibold">Active Jobs</div>
                <div className="text-4xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent mt-2">
                  {activeJobs.length}
                </div>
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
                <div className="text-4xl font-bold font-display bg-gradient-to-r from-green-500 to-emerald-500 bg-clip-text text-transparent mt-2">
                  {completedJobs.length}
                </div>
              </div>
              <div className="w-14 h-14 bg-gradient-to-br from-green-100 to-emerald-100 rounded-2xl flex items-center justify-center text-3xl shadow-lg">
                ✅
              </div>
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Link
            href="/rewards"
            className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-xl border border-purple-200 hover:shadow-lg transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-3xl">🎁</div>
              <svg className="w-5 h-5 text-purple-600 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <div className="font-bold text-gray-900">Rewards</div>
            <div className="text-sm text-gray-600">Earn points & redeem rewards</div>
          </Link>

          <Link
            href="/messages"
            className="bg-gradient-to-br from-blue-50 to-cyan-50 p-6 rounded-xl border border-blue-200 hover:shadow-lg transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-3xl">💬</div>
              <svg className="w-5 h-5 text-blue-600 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <div className="font-bold text-gray-900">Messages</div>
            <div className="text-sm text-gray-600">Chat with your cleaners</div>
          </Link>

          <Link
            href="/client/favorites"
            className="bg-gradient-to-br from-yellow-50 to-orange-50 p-6 rounded-xl border border-yellow-200 hover:shadow-lg transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-3xl">⭐</div>
              <svg className="w-5 h-5 text-yellow-600 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <div className="font-bold text-gray-900">Favorites</div>
            <div className="text-sm text-gray-600">Your trusted cleaners</div>
          </Link>

          <Link
            href="/corporate/dashboard"
            className="bg-gradient-to-br from-teal-50 to-green-50 p-6 rounded-xl border border-teal-200 hover:shadow-lg transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-3xl">🏢</div>
              <svg className="w-5 h-5 text-teal-600 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <div className="font-bold text-gray-900">Corporate</div>
            <div className="text-sm text-gray-600">Multi-location management</div>
          </Link>
        </div>

        {/* Awaiting Approval Section */}
        {awaitingApprovalJobs.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold font-display bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">
              👤 Awaiting Your Approval ({awaitingApprovalJobs.length})
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              {awaitingApprovalJobs.map((job) => (
                <div
                  key={job.id}
                  className="bg-white rounded-2xl shadow-lg border-2 border-purple-200 overflow-hidden hover:shadow-2xl transition-all"
                >
                  <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 border-b-2 border-purple-200">
                    <h3 className="font-bold font-display text-xl text-gray-900">{formatJobType(job.jobType)}</h3>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="inline-flex px-3 py-1 rounded-full text-xs font-bold bg-purple-200 text-purple-900">
                        PENDING APPROVAL
                      </span>
                      <span className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                        £{job.suggestedPrice.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    {/* Cleaner Info */}
                    <div className="bg-teal-50 border border-teal-200 rounded-xl p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg">
                          {job.cleanerName?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-gray-900">{job.cleanerName}</div>
                          <div className="text-xs text-gray-600">Wants to accept this job</div>
                        </div>
                      </div>
                      {job.cleanerEmail && (
                        <div className="text-sm text-gray-700">
                          📧 {job.cleanerEmail}
                        </div>
                      )}
                      {job.cleanerPhone && (
                        <div className="text-sm text-gray-700 mt-1">
                          📞 {job.cleanerPhone}
                        </div>
                      )}
                    </div>

                    {/* Job Details */}
                    <div className="text-sm text-gray-700">
                      <div className="flex items-center gap-2 mb-1">
                        <svg className="w-4 h-4 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                        </svg>
                        {job.address}
                      </div>
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                        </svg>
                        {job.requestedDate.toLocaleDateString('en-GB', {
                          weekday: 'short',
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                        {job.requestedTime && ` • ${job.requestedTime}`}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-2 gap-3 pt-3">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleRejectCleaner(job.id)
                        }}
                        disabled={actionLoading}
                        className="px-4 py-2 bg-white border-2 border-red-500 text-red-600 rounded-lg font-bold hover:bg-red-50 transition-all disabled:opacity-50"
                      >
                        ❌ Reject
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleApproveCleaner(job.id)
                        }}
                        disabled={actionLoading}
                        className="px-4 py-2 bg-gradient-to-r from-teal-600 to-cyan-600 text-white rounded-lg font-bold hover:shadow-lg transition-all disabled:opacity-50"
                      >
                        ✓ Approve
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Jobs List */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-3xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
              Your Jobs
            </h2>
            {jobs.length > jobsPerPage && (
              <div className="text-sm text-gray-500">
                Showing {startIndex + 1}-{Math.min(endIndex, jobs.length)} of {jobs.length}
              </div>
            )}
          </div>
          {jobs.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg border border-teal-100 p-12 text-center">
              <div className="text-gray-400 text-6xl mb-4">📋</div>
              <p className="text-gray-600 mb-4 text-lg">No jobs posted yet</p>
              <button
                onClick={() => setShowPostJobDrawer(true)}
                className="text-teal-600 font-bold hover:underline text-lg"
              >
                Post your first job →
              </button>
            </div>
          ) : (
            <>
              <div className="grid md:grid-cols-2 gap-6 mb-6">
                {paginatedJobs.map((job) => (
                <div
                  key={job.id}
                  onClick={() => handleViewJob(job)}
                  className="bg-white rounded-2xl shadow-lg border-2 border-teal-100 overflow-hidden hover:shadow-2xl hover:scale-[1.02] transition-all cursor-pointer"
                >
                  {/* Card Header */}
                  <div className={`p-4 ${
                    job.status === 'pending' ? 'bg-gradient-to-r from-amber-50 to-orange-50 border-b-2 border-amber-200' :
                    job.status === 'pending_approval' ? 'bg-gradient-to-r from-purple-50 to-pink-50 border-b-2 border-purple-200' :
                    job.status === 'approved' ? 'bg-gradient-to-r from-teal-50 to-cyan-50 border-b-2 border-teal-200' :
                    job.status === 'in_progress' ? 'bg-gradient-to-r from-teal-50 to-cyan-50 border-b-2 border-teal-200' :
                    job.status === 'completed' ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-b-2 border-green-200' :
                    'bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200'
                  }`}>
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold font-display text-xl text-gray-900">{formatJobType(job.jobType)}</h3>
                        <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold mt-2 ${
                          job.status === 'pending' ? 'bg-amber-200 text-amber-900' :
                          job.status === 'pending_approval' ? 'bg-purple-200 text-purple-900' :
                          job.status === 'approved' ? 'bg-teal-200 text-teal-900' :
                          job.status === 'in_progress' ? 'bg-teal-200 text-teal-900' :
                          job.status === 'completed' ? 'bg-green-200 text-green-900' :
                          'bg-gray-200 text-gray-900'
                        }`}>
                          {job.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-gray-500 font-medium">Price</div>
                        <div className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                          £{job.suggestedPrice.toFixed(2)}
                        </div>
                        {job.isPaid && (
                          <span className="text-xs text-green-600 font-semibold">✓ Paid</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 space-y-3">
                    {/* Location */}
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-gray-500 font-medium">Location</div>
                        <div className="text-sm text-gray-700 font-medium">{job.address}</div>
                      </div>
                    </div>

                    {/* Date & Time */}
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-gray-500 font-medium">Scheduled</div>
                        <div className="text-sm text-gray-700 font-medium">
                          {job.requestedDate.toLocaleDateString('en-GB', {
                            weekday: 'short',
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                          {job.requestedTime && ` • ${job.requestedTime}`}
                        </div>
                      </div>
                    </div>

                    {/* Cleaner */}
                    {job.cleanerName && (
                      <div className="flex items-start gap-3">
                        {job.cleanerProfilePicture ? (
                          <img
                            src={job.cleanerProfilePicture}
                            alt={job.cleanerName}
                            className="w-8 h-8 rounded-lg object-cover flex-shrink-0 border-2 border-teal-100"
                          />
                        ) : (
                          <div className="w-8 h-8 bg-gradient-to-br from-teal-100 to-cyan-100 rounded-lg flex items-center justify-center flex-shrink-0 border-2 border-teal-100">
                            <span className="text-teal-600 font-bold text-xs">
                              {job.cleanerName.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="text-xs text-gray-500 font-medium">Cleaner</div>
                          <div className="text-sm text-gray-700 font-medium">{job.cleanerName}</div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Footer */}
                  <div className="p-4 bg-gray-50 border-t border-gray-100">
                    <div className="text-center text-teal-600 font-semibold text-sm">
                      Click to view details →
                    </div>
                  </div>
                </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center gap-2">
                  <button
                    onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
                    disabled={currentPage === 0}
                    className="px-4 py-2 bg-white border-2 border-teal-200 text-teal-600 rounded-xl font-bold hover:bg-teal-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    ← Previous
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentPage(i)}
                      className={`px-4 py-2 rounded-xl font-bold transition-all ${
                        currentPage === i
                          ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-lg'
                          : 'bg-white border-2 border-teal-200 text-teal-600 hover:bg-teal-50'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}

                  <button
                    onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
                    disabled={currentPage === totalPages - 1}
                    className="px-4 py-2 bg-white border-2 border-teal-200 text-teal-600 rounded-xl font-bold hover:bg-teal-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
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
      {showJobModal && selectedJob && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex justify-between items-start z-10">
              <div>
                <h2 className="text-2xl font-bold font-display text-gray-900">
                  {formatJobType(selectedJob.jobType)}
                </h2>
                <div className="flex items-center gap-2 mt-2">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                      selectedJob.status === 'pending'
                        ? 'bg-amber-200 text-amber-800'
                        : selectedJob.status === 'pending_approval'
                        ? 'bg-purple-200 text-purple-800'
                        : selectedJob.status === 'approved'
                        ? 'bg-teal-200 text-teal-800'
                        : selectedJob.status === 'in_progress'
                        ? 'bg-teal-200 text-teal-800'
                        : selectedJob.status === 'completed'
                        ? 'bg-green-200 text-green-800'
                        : 'bg-gray-200 text-gray-800'
                    }`}
                  >
                    {selectedJob.status.toUpperCase().replace('_', ' ')}
                  </span>
                  {selectedJob.isPaid && (
                    <span className="text-sm text-green-600 font-semibold">✓ Paid</span>
                  )}
                </div>
              </div>
              <button
                onClick={() => setShowJobModal(false)}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Price */}
              <div className="bg-gradient-to-r from-teal-50 to-cyan-50 p-6 rounded-xl border border-teal-100">
                <div className="text-sm text-gray-600 font-medium mb-1">Total Price</div>
                <div className="text-4xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                  £{selectedJob.suggestedPrice.toFixed(2)}
                </div>
              </div>

              {/* Job Details Grid */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <div className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">Location</div>
                    <div className="text-gray-900 font-medium">{selectedJob.address}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">Date & Time</div>
                    <div className="text-gray-900 font-medium">
                      {selectedJob.requestedDate.toLocaleDateString('en-GB')}
                      {selectedJob.requestedTime && ` at ${selectedJob.requestedTime}`}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">Duration</div>
                    <div className="text-gray-900 font-medium">{selectedJob.estimatedDurationMinutes} minutes</div>
                  </div>
                </div>

                <div className="space-y-3">
                  {selectedJob.cleanerName && (
                    <div>
                      <div className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">Cleaner</div>
                      <div className="text-gray-900 font-medium">{selectedJob.cleanerName}</div>
                    </div>
                  )}
                  <div>
                    <div className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">Priority</div>
                    <div className="text-gray-900 font-medium capitalize">{selectedJob.priority}</div>
                  </div>
                </div>
              </div>

              {/* Description */}
              {selectedJob.description && (
                <div>
                  <div className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-2">Description</div>
                  <div className="text-gray-700 bg-gray-50 p-4 rounded-xl">{selectedJob.description}</div>
                </div>
              )}

              {/* Cleaner Approval Section - Pending Approval */}
              {selectedJob.status === 'pending_approval' && selectedJob.cleanerName && (
                <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-6">
                  <div className="text-sm font-semibold text-purple-900 mb-4">👤 Cleaner Waiting for Your Approval</div>

                  <div className="bg-white rounded-xl p-4 mb-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-14 h-14 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg">
                        {selectedJob.cleanerName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-gray-900 text-lg">{selectedJob.cleanerName}</div>
                        <div className="text-xs text-gray-600">Paid £10 to accept this job</div>
                      </div>
                    </div>

                    {selectedJob.cleanerEmail && (
                      <div className="flex items-center gap-2 text-sm text-gray-700 mb-2">
                        <svg className="w-4 h-4 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                          <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                        </svg>
                        {selectedJob.cleanerEmail}
                      </div>
                    )}

                    {selectedJob.cleanerPhone && (
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <svg className="w-4 h-4 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                        </svg>
                        {selectedJob.cleanerPhone}
                      </div>
                    )}
                  </div>

                  <div className="text-xs text-purple-800 mb-4">
                    Review the cleaner's contact information and decide whether to approve them for this job.
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => handleRejectCleaner(selectedJob.id)}
                      disabled={actionLoading}
                      className="px-6 py-3 bg-white border-2 border-red-500 text-red-600 rounded-xl font-bold hover:bg-red-50 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      {actionLoading ? 'Processing...' : 'Reject'}
                    </button>
                    <button
                      onClick={() => handleApproveCleaner(selectedJob.id)}
                      disabled={actionLoading}
                      className="px-6 py-3 bg-gradient-to-r from-teal-600 to-cyan-600 text-white rounded-xl font-bold hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      {actionLoading ? 'Processing...' : 'Approve Cleaner'}
                    </button>
                  </div>
                </div>
              )}

              {/* Completion Photos */}
              {selectedJob.status === 'completed' && selectedJob.completionPhotos && selectedJob.completionPhotos.length > 0 && (
                <div>
                  <div className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-3">Completion Photos</div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {selectedJob.completionPhotos.map((photo, index) => (
                      <img
                        key={index}
                        src={photo}
                        alt={`Completion photo ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg border-2 border-teal-100 shadow-md cursor-pointer hover:scale-105 transition-transform"
                        onClick={() => window.open(photo, '_blank')}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Completion Notes */}
              {selectedJob.status === 'completed' && selectedJob.completionNotes && (
                <div>
                  <div className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-2">Cleaner's Notes</div>
                  <div className="text-gray-700 bg-gradient-to-br from-teal-50 to-cyan-50 p-4 rounded-xl border border-teal-100">
                    {selectedJob.completionNotes}
                  </div>
                </div>
              )}

              {/* Info: Payment handled off-platform */}
              {(selectedJob.status === 'approved' || selectedJob.status === 'in_progress') && (
                <div className="bg-teal-50 border border-teal-200 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <svg className="w-6 h-6 text-teal-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                    <div>
                      <div className="font-semibold text-teal-900 mb-1">Payment Arrangement</div>
                      <div className="text-sm text-teal-800">
                        Settle payment of £{selectedJob.suggestedPrice.toFixed(2)} directly with {selectedJob.cleanerName} after job completion.
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 flex-wrap pt-4 border-t border-gray-200">

                {selectedJob.status === 'completed' && !selectedJob.rated && (
                  <button
                    onClick={() => openReviewModal(selectedJob)}
                    className="flex-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white py-3 px-6 rounded-xl font-bold hover:shadow-lg transition-all"
                  >
                    ⭐ Rate Cleaner
                  </button>
                )}

                {selectedJob.status === 'pending' && (
                  <button
                    onClick={() => handleCancelJob(selectedJob.id)}
                    disabled={actionLoading}
                    className="flex-1 bg-red-600 text-white py-3 px-6 rounded-xl font-bold hover:bg-red-700 transition-all disabled:opacity-50"
                  >
                    {actionLoading ? 'Cancelling...' : '✕ Cancel Job'}
                  </button>
                )}

                {selectedJob.cleanerId && selectedJob.status !== 'cancelled' && (
                  <Link
                    href={`/dashboard/messages?jobId=${selectedJob.id}`}
                    className="flex-1 bg-gray-100 text-gray-700 py-3 px-6 rounded-xl font-bold hover:bg-gray-200 transition-all text-center"
                  >
                    💬 Message
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {showReviewModal && selectedJob && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold font-display text-gray-900">Rate Your Cleaner</h2>
              <p className="text-gray-600 mt-1">Share your experience with {selectedJob.cleanerName}</p>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Star Rating */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">Rating</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="text-4xl transition-transform hover:scale-110"
                    >
                      {star <= rating ? '⭐' : '☆'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Review Text */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Your Review</label>
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white"
                  placeholder="Tell us about your experience..."
                />
              </div>

              {/* Photo Upload */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Photos (Optional)
                </label>
                <ClientFeedbackPhotoUpload
                  jobId={selectedJob.id}
                  onPhotosChange={setReviewPhotos}
                  maxPhotos={5}
                />
                <p className="text-xs text-gray-500 mt-2">
                  {rating >= 4
                    ? 'Share photos of the excellent work done!'
                    : 'Upload photos to help us understand any issues or concerns'
                  }
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowReviewModal(false)
                    setRating(5)
                    setReviewText('')
                    setReviewPhotos([])
                  }}
                  className="flex-1 bg-gray-100 text-gray-700 py-3 px-6 rounded-xl font-bold hover:bg-gray-200 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitReview}
                  disabled={actionLoading}
                  className="flex-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white py-3 px-6 rounded-xl font-bold hover:shadow-lg transition-all disabled:opacity-50"
                >
                  {actionLoading ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notifications Sidebar */}
      {showNotificationsSidebar && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            onClick={() => setShowNotificationsSidebar(false)}
          />

          {/* Sidebar */}
          <div className="fixed top-0 right-0 h-full w-full sm:w-96 bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-out flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-teal-600 to-cyan-600">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white">Notifications</h2>
                <button
                  onClick={() => setShowNotificationsSidebar(false)}
                  className="p-2 hover:bg-white/10 rounded-xl transition-colors"
                >
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Notifications List */}
            <div className="flex-1 overflow-y-auto p-4">
              <div className="text-center py-12 text-gray-400">
                <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <p className="text-sm">No notifications yet</p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Post Job Drawer */}
      <PostJobDrawer
        isOpen={showPostJobDrawer}
        onClose={() => setShowPostJobDrawer(false)}
        onJobPosted={() => {
          // Jobs will auto-update via the Firestore listener
          toast.success('Job posted and cleaners have been notified!')
        }}
      />
    </div>
  )
}
