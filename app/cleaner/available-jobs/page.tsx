'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/hooks/useAuth'
import { db, auth } from '@/lib/firebase/config'
import { collection, query, where, onSnapshot, orderBy, doc, updateDoc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { Job, JobType, JobPriority } from '@/lib/types'
import toast from 'react-hot-toast'
import JobDetailsModal from '@/components/JobDetailsModal'
import NotificationsDrawer from '@/components/NotificationsDrawer'
import PayToAcceptJobModal from '@/components/PayToAcceptJobModal'
import { calculateDistance, formatDistance } from '@/lib/utils/distance'
import { formatJobType } from '@/lib/utils/formatters'
import { getCleanerAccessedJobs, JOB_ACCESS_FEE } from '@/lib/utils/job-access'

export default function AvailableJobsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { userData, loading } = useAuth()
  const [jobs, setJobs] = useState<Job[]>([])
  const [loadingJobs, setLoadingJobs] = useState(true)
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [jobToPay, setJobToPay] = useState<Job | null>(null)
  const [accessedJobIds, setAccessedJobIds] = useState<string[]>([])

  // Filters and pagination
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedJobType, setSelectedJobType] = useState<JobType | ''>('')
  const [selectedPriority, setSelectedPriority] = useState<JobPriority | ''>('')
  const [customRadius, setCustomRadius] = useState<number | null>(null) // null means use default service radius
  const [currentPage, setCurrentPage] = useState(0)
  const jobsPerPage = 6

  // Handle payment success/cancel from Stripe Checkout
  useEffect(() => {
    const paymentStatus = searchParams.get('payment')
    const jobId = searchParams.get('job_id')

    if (paymentStatus === 'success' && jobId) {
      // CRITICAL: Reload accessed jobs with retry logic to handle webhook race condition
      const reloadAccessedJobsWithRetry = async () => {
        if (!userData?.id) return

        console.log('💳 Payment successful - checking job access with retry...')

        let attempts = 0
        const maxAttempts = 6
        const retryDelays = [500, 1000, 2000, 3000, 4000, 5000] // Progressive delays

        const checkAccess = async (): Promise<void> => {
          attempts++
          console.log(`🔄 Attempt ${attempts}/${maxAttempts}`)

          const accessedIds = await getCleanerAccessedJobs(userData.id)

          if (accessedIds.includes(jobId)) {
            console.log('✅ Job access confirmed!')
            setAccessedJobIds(accessedIds)
            toast.success('Payment successful! You can now accept this job.')
            router.replace('/cleaner/available-jobs')
            return
          }

          if (attempts < maxAttempts) {
            const delay = retryDelays[attempts - 1]
            console.log(`⏳ Not found yet. Retrying in ${delay}ms...`)
            await new Promise(resolve => setTimeout(resolve, delay))
            return checkAccess()
          }

          // Max attempts reached - add to local state as fallback (webhook may be delayed)
          console.warn('⚠️ Webhook delayed. Unlocking job locally - will sync on next page load.')
          setAccessedJobIds(prev => {
            const updated = [...prev, jobId]
            console.log('📝 Local accessed jobs updated:', updated)
            return updated
          })
          toast.success('Payment successful! Job unlocked. (Webhook may take a moment to sync)')
          router.replace('/cleaner/available-jobs')
        }

        await checkAccess()
      }

      reloadAccessedJobsWithRetry()
    } else if (paymentStatus === 'cancelled') {
      toast.error('Payment cancelled. You can try again anytime.')
      router.replace('/cleaner/available-jobs')
    }
  }, [searchParams, router, userData?.id])

  // Load accessed jobs
  useEffect(() => {
    if (!userData?.id) return

    const loadAccessedJobs = async () => {
      const accessedIds = await getCleanerAccessedJobs(userData.id)
      setAccessedJobIds(accessedIds)
    }

    loadAccessedJobs()
  }, [userData?.id])

  useEffect(() => {
    if (!loading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'cleaner') {
      router.push('/')
      return
    }

    // Subscribe to pending jobs
    const q = query(
      collection(db, 'jobs'),
      where('status', '==', 'pending'),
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

  // Filter jobs
  const filteredJobs = jobs.filter((job) => {
    const matchesSearch =
      searchQuery === '' ||
      job.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.clientName.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesJobType = selectedJobType === '' || job.jobType === selectedJobType
    const matchesPriority = selectedPriority === '' || job.priority === selectedPriority

    // Check if job is within cleaner's service radius
    let withinRadius = true

    // Only filter by radius if we have both cleaner location and job location
    if (userData?.cleanerProfile?.currentLocation && job.location) {
      const cleanerLocation = userData.cleanerProfile.currentLocation

      // Use custom radius if set, otherwise use default service radius
      const serviceRadius = customRadius !== null
        ? customRadius
        : (userData.cleanerProfile.serviceRadiusMiles || 10)

      const distance = calculateDistance(
        cleanerLocation.latitude,
        cleanerLocation.longitude,
        job.location.latitude,
        job.location.longitude
      )

      console.log(`Job "${job.jobType}" at ${job.address}:`, {
        jobLat: job.location.latitude,
        jobLon: job.location.longitude,
        cleanerLat: cleanerLocation.latitude,
        cleanerLon: cleanerLocation.longitude,
        distance: distance.toFixed(2) + ' miles',
        serviceRadius: serviceRadius + ' miles',
        withinRadius: distance <= serviceRadius
      })

      withinRadius = distance <= serviceRadius
    } else {
      // Log missing location data
      if (!userData?.cleanerProfile?.currentLocation) {
        console.warn('⚠️ Cleaner current location not set - showing all jobs')
      }
      if (!job.location) {
        console.warn(`⚠️ Job "${job.jobType}" missing location data`)
      }
    }

    return matchesSearch && matchesJobType && matchesPriority && withinRadius
  })

  // Paginate jobs
  const startIndex = currentPage * jobsPerPage
  const endIndex = startIndex + jobsPerPage
  const paginatedJobs = filteredJobs.slice(startIndex, endIndex)
  const totalPages = Math.ceil(filteredJobs.length / jobsPerPage)

  const handleAcceptJob = async (jobId: string, job: Job) => {
    if (!userData) return

    // Check if cleaner has paid to access this job
    const hasAccess = accessedJobIds.includes(jobId)

    if (!hasAccess) {
      // Show payment modal
      setJobToPay(job)
      setIsPaymentModalOpen(true)
      return
    }

    // Cleaner has paid, proceed with acceptance
    try {
      await updateDoc(doc(db, 'jobs', jobId), {
        status: 'pending_approval', // Client needs to approve cleaner
        cleanerId: userData.id,
        cleanerName: userData.fullName,
        cleanerProfilePicture: userData.profilePicture || userData.photoUrl || null,
        cleanerEmail: userData.email,
        cleanerPhone: userData.phoneNumber,
        acceptedAt: new Date(),
        updatedAt: new Date(),
      })

      toast.success('Job accepted! Waiting for client approval.')
      router.push('/cleaner/dashboard')
    } catch (error) {
      console.error('Error accepting job:', error)
      toast.error('Failed to accept job')
    }
  }

  const handlePaymentSuccess = async () => {
    // Reload accessed jobs after successful payment
    if (userData?.id) {
      const accessedIds = await getCleanerAccessedJobs(userData.id)
      setAccessedJobIds(accessedIds)
      toast.success('Payment successful! You can now accept this job.')
    }
  }

  const handleRefreshAccess = async () => {
    if (!userData?.id) return
    toast.loading('Refreshing job access...')
    const accessedIds = await getCleanerAccessedJobs(userData.id)
    console.log('🔄 Manual refresh - accessed jobs:', accessedIds)
    setAccessedJobIds(accessedIds)
    toast.dismiss()
    toast.success(`Found ${accessedIds.length} accessible jobs`)
  }

  const handleViewDetails = (job: Job) => {
    setSelectedJob(job)
    setIsModalOpen(true)
  }

  const resetFilters = () => {
    setSearchQuery('')
    setSelectedJobType('')
    setSelectedPriority('')
    setCustomRadius(null)
    setCurrentPage(0)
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

  const handleSetCurrentLocation = async () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser')
      return
    }

    if (!userData?.id) return

    toast.loading('Getting your location...')

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await updateDoc(doc(db, 'users', userData.id), {
            'cleanerProfile.currentLocation': {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude
            },
            'cleanerProfile.lastLocationUpdate': new Date()
          })

          toast.dismiss()
          toast.success('Location updated successfully!')
        } catch (error) {
          console.error('Error updating location:', error)
          toast.dismiss()
          toast.error('Failed to update location')
        }
      },
      (error) => {
        console.error('Geolocation error:', error)
        toast.dismiss()
        toast.error('Could not get your location. Please enable location access.')
      }
    )
  }

  if (loading || loadingJobs) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin h-16 w-16 border-4 border-teal-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Sticky Navigation */}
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
        {/* Warning: No Current Location Set */}
        {userData?.cleanerProfile && !userData.cleanerProfile.currentLocation && (
          <div className="mb-6 bg-red-50 border-2 border-red-200 rounded-2xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 bg-red-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="flex-1">
                <div className="font-bold text-red-900 mb-1">⚠️ Location Not Set</div>
                <div className="text-sm text-red-800 mb-3">
                  Your current location is not set. Radius filtering is disabled and you're seeing ALL jobs.
                  Click below to use your current location or update manually in settings.
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleSetCurrentLocation}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-all text-sm flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                    </svg>
                    Use My Current Location
                  </button>
                  <Link
                    href="/dashboard/profile"
                    className="px-4 py-2 bg-white border-2 border-red-600 text-red-600 rounded-lg font-semibold hover:bg-red-50 transition-all text-sm"
                  >
                    Settings
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Service Radius Info */}
        {userData?.cleanerProfile && userData.cleanerProfile.currentLocation && (
          <div className={`mb-6 bg-gradient-to-r rounded-2xl p-4 border-2 ${
            customRadius !== null
              ? 'from-amber-50 to-orange-50 border-amber-200'
              : 'from-teal-50 to-cyan-50 border-teal-200'
          }`}>
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 bg-gradient-to-br rounded-xl flex items-center justify-center shadow-lg ${
                customRadius !== null
                  ? 'from-amber-600 to-orange-600'
                  : 'from-teal-600 to-cyan-600'
              }`}>
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="flex-1">
                <div className="font-bold text-gray-900">
                  {customRadius !== null ? 'Custom Search Radius' : 'Service Radius'}
                </div>
                <div className="text-sm text-gray-600">
                  Showing jobs within <span className={`font-semibold ${customRadius !== null ? 'text-amber-600' : 'text-teal-600'}`}>
                    {customRadius !== null ? customRadius : (userData.cleanerProfile.serviceRadiusMiles || 10)} miles
                  </span> of your location
                  {customRadius !== null && (
                    <span className="ml-1 text-amber-700">
                      (customized)
                    </span>
                  )}
                </div>
              </div>
              {customRadius === null ? (
                <Link
                  href="/dashboard/profile"
                  className="px-4 py-2 bg-white border-2 border-teal-600 text-teal-600 rounded-lg font-semibold hover:bg-teal-50 transition-all text-sm"
                >
                  Update Settings
                </Link>
              ) : (
                <button
                  onClick={() => setCustomRadius(null)}
                  className="px-4 py-2 bg-white border-2 border-amber-600 text-amber-600 rounded-lg font-semibold hover:bg-amber-50 transition-all text-sm"
                >
                  Reset to Default
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">Available Jobs</h1>
            <p className="text-gray-600 mt-2 font-medium">Browse and accept cleaning jobs in your area</p>
            {accessedJobIds.length > 0 && (
              <p className="text-sm text-teal-600 font-semibold mt-1">
                ✓ {accessedJobIds.length} job{accessedJobIds.length !== 1 ? 's' : ''} unlocked
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleRefreshAccess}
              className="px-4 py-2 text-cyan-600 hover:bg-cyan-50 rounded-lg font-semibold transition-colors flex items-center gap-2"
              title="Refresh job access status"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh Access
            </button>
            <button
              onClick={resetFilters}
              className="px-4 py-2 text-teal-600 hover:bg-teal-50 rounded-lg font-semibold transition-colors"
            >
              Clear Filters
            </button>
            <Link
              href="/cleaner/dashboard"
              className="bg-gradient-to-r from-teal-600 to-cyan-600 text-white px-6 py-3 rounded-xl font-bold font-display hover:shadow-2xl hover:scale-105 transition-all inline-flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border-2 border-teal-100 p-6 mb-6">
          <div className="space-y-4">
            {/* Search */}
            <div>
              <input
                type="text"
                placeholder="Search by location, client, or description..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(0)
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Filters */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Job Type
                </label>
                <select
                  value={selectedJobType}
                  onChange={(e) => {
                    setSelectedJobType(e.target.value as JobType | '')
                    setCurrentPage(0)
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">All Types</option>
                  <option value="home">Home Cleaning</option>
                  <option value="office">Office Cleaning</option>
                  <option value="deepClean">Deep Clean</option>
                  <option value="moveInOut">Move In/Out</option>
                  <option value="postConstruction">Post Construction</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Priority
                </label>
                <select
                  value={selectedPriority}
                  onChange={(e) => {
                    setSelectedPriority(e.target.value as JobPriority | '')
                    setCurrentPage(0)
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">All</option>
                  <option value="instant">Instant</option>
                  <option value="scheduled">Scheduled</option>
                </select>
              </div>
            </div>

            {/* Radius Slider */}
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-gray-700">
                  Search Radius
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                    {customRadius !== null ? customRadius : (userData?.cleanerProfile?.serviceRadiusMiles || 10)}
                  </span>
                  <span className="text-sm text-gray-600 font-semibold">miles</span>
                  {customRadius !== null && (
                    <button
                      onClick={() => {
                        setCustomRadius(null)
                        setCurrentPage(0)
                      }}
                      className="ml-2 text-xs text-teal-600 hover:text-teal-700 font-semibold underline"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min="1"
                max="50"
                value={customRadius !== null ? customRadius : (userData?.cleanerProfile?.serviceRadiusMiles || 10)}
                onChange={(e) => {
                  setCustomRadius(parseInt(e.target.value))
                  setCurrentPage(0)
                }}
                className="w-full h-3 bg-gradient-to-r from-teal-200 to-cyan-200 rounded-lg appearance-none cursor-pointer slider"
                style={{
                  background: `linear-gradient(to right, rgb(20 184 166) 0%, rgb(6 182 212) ${((customRadius !== null ? customRadius : (userData?.cleanerProfile?.serviceRadiusMiles || 10)) / 50) * 100}%, rgb(209 250 229) ${((customRadius !== null ? customRadius : (userData?.cleanerProfile?.serviceRadiusMiles || 10)) / 50) * 100}%, rgb(207 250 254) 100%)`
                }}
              />
              <div className="flex justify-between text-xs text-gray-500 mt-2">
                <span>1 mile</span>
                <span>25 miles</span>
                <span>50 miles</span>
              </div>
              {customRadius !== null && (
                <div className="mt-3 p-3 bg-teal-50 border border-teal-200 rounded-lg">
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-teal-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                    <div className="text-xs text-teal-800">
                      <span className="font-semibold">Custom radius active:</span> Showing jobs within {customRadius} miles. Your default setting ({userData?.cleanerProfile?.serviceRadiusMiles || 10} miles) will be restored when you reset.
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="text-sm text-gray-600">
              Showing {paginatedJobs.length} of {filteredJobs.length} jobs
            </div>
          </div>
        </div>

        {/* Jobs List */}
        {filteredJobs.length === 0 ? (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border-2 border-teal-100 p-12 text-center">
            <div className="text-gray-400 text-6xl mb-4">🔍</div>
            <p className="text-gray-600 mb-4 text-lg">No jobs match your filters</p>
            <button
              onClick={resetFilters}
              className="text-teal-600 font-bold text-lg hover:underline"
            >
              Clear filters →
            </button>
          </div>
        ) : (
          <>
            <div className="grid md:grid-cols-2 gap-6 mb-6">
              {paginatedJobs.map((job) => {
                // Calculate distance for this job
                let distance = 0
                if (userData?.cleanerProfile?.currentLocation && job.location) {
                  distance = calculateDistance(
                    userData.cleanerProfile.currentLocation.latitude,
                    userData.cleanerProfile.currentLocation.longitude,
                    job.location.latitude,
                    job.location.longitude
                  )
                }

                // Check if cleaner has paid to access this job
                const hasAccess = accessedJobIds.includes(job.id)

                return (
                <div
                  key={job.id}
                  className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border-2 border-teal-100 overflow-hidden hover:shadow-2xl hover:scale-[1.02] transition-all"
                >
                  {/* Card Header */}
                  <div className="bg-gradient-to-r from-teal-600 to-cyan-600 p-6 text-white">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="text-2xl font-bold">
                        {formatJobType(job.jobType)}
                      </h3>
                      <div className="flex items-center gap-2">
                        {hasAccess && (
                          <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-green-400 text-green-900">
                            ✓ Paid
                          </span>
                        )}
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                            job.priority === 'instant'
                              ? 'bg-yellow-300 text-yellow-900'
                              : 'bg-white/20 backdrop-blur-sm'
                          }`}
                        >
                          {job.priority === 'instant' ? '⚡ Instant' : '📅 Scheduled'}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-white/90">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                            clipRule="evenodd"
                          />
                        </svg>
                        <span className="font-medium">{job.address}</span>
                      </div>
                      {distance > 0 && (
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-white/20 backdrop-blur-sm rounded-full text-xs font-semibold">
                            📍 {formatDistance(distance)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-6">
                    {/* Description */}
                    {job.description && (
                      <p className="text-gray-700 mb-4 p-3 bg-gray-50 rounded-lg text-sm line-clamp-3">
                        {job.description}
                      </p>
                    )}

                    {/* Job Details */}
                    <div className="space-y-3 mb-4">
                      <div className="flex items-center gap-3 text-gray-700">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-100 to-cyan-100 flex items-center justify-center shadow-md">
                          <svg className="w-5 h-5 text-teal-600" fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </div>
                        <div className="text-sm">
                          <span className="font-medium">
                            {job.requestedDate.toLocaleDateString('en-GB')}
                          </span>
                          <span className="mx-2">•</span>
                          <span>
                            {job.requestedDate.toLocaleTimeString('en-GB', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-gray-700">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-100 to-blue-100 flex items-center justify-center shadow-md">
                          <svg className="w-5 h-5 text-cyan-600" fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </div>
                        <span className="text-sm font-medium">
                          {job.estimatedDurationMinutes} minutes
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-gray-700">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-100 to-teal-100 flex items-center justify-center shadow-md">
                          <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </div>
                        <span className="text-sm font-bold">
                          {hasAccess ? job.clientName : `${job.clientName.split(' ')[0]} ${job.clientName.split(' ')[1]?.charAt(0) || ''}***`}
                        </span>
                        {!hasAccess && (
                          <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                          </svg>
                        )}
                      </div>
                    </div>

                    {/* Price and Action */}
                    <div className="flex items-center justify-between pt-4 border-t-2 border-teal-100">
                      <div>
                        <div className="text-xs text-gray-500 mb-1 font-semibold">Payment</div>
                        {job.showPriceToCleaners === false && !hasAccess ? (
                          <div className="flex items-center gap-2">
                            <div className="text-2xl font-bold font-display text-gray-400">
                              £••••
                            </div>
                            <div className="flex items-center gap-1 text-xs text-amber-600 font-semibold">
                              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                              </svg>
                              Hidden
                            </div>
                          </div>
                        ) : (
                          <div className="text-3xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                            £{job.suggestedPrice.toFixed(2)}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => handleViewDetails(job)}
                          className="px-6 py-2 bg-white border-2 border-teal-600 text-teal-600 rounded-lg font-bold hover:bg-teal-50 transition-all"
                        >
                          View Details
                        </button>
                        <button
                          onClick={() => handleAcceptJob(job.id, job)}
                          className={`px-6 py-2 rounded-lg font-bold hover:shadow-lg transition-all flex items-center justify-center gap-2 ${
                            hasAccess
                              ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white'
                              : 'bg-gradient-to-r from-amber-500 to-orange-500 text-white'
                          }`}
                        >
                          {hasAccess ? (
                            <>
                              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                              Accept Job
                            </>
                          ) : (
                            <>
                              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                              </svg>
                              Pay £{JOB_ACCESS_FEE} to Accept
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )})}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border-2 border-teal-100 p-6 flex items-center justify-center gap-4">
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
      </main>

      {/* Job Details Modal */}
      <JobDetailsModal
        job={selectedJob}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAccept={handleAcceptJob}
        showAcceptButton={true}
        hasAccess={selectedJob ? accessedJobIds.includes(selectedJob.id) : false}
      />

      {/* Notifications Drawer */}
      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />

      {/* Payment Modal */}
      {isPaymentModalOpen && jobToPay && userData && (
        <PayToAcceptJobModal
          job={jobToPay}
          cleanerId={userData.id}
          onClose={() => {
            setIsPaymentModalOpen(false)
            setJobToPay(null)
          }}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  )
}
