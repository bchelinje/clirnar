'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { collection, addDoc, query, where, orderBy, limit, getDocs } from 'firebase/firestore'
import PostcodeAutocomplete from '@/components/PostcodeAutocomplete'
import { PostcodeResult } from '@/lib/services/postcodeService'
import { JobType, JobPriority, GeoLocation } from '@/lib/types'
import toast from 'react-hot-toast'

export default function PostJobPage() {
  const router = useRouter()
  const { userData, loading } = useAuth()
  const [submitting, setSubmitting] = useState(false)

  // Form state
  const [jobType, setJobType] = useState<JobType>('home')
  const [priority, setPriority] = useState<JobPriority>('scheduled')
  const [postcode, setPostcode] = useState('')
  const [addressLine1, setAddressLine1] = useState('')
  const [addressLine2, setAddressLine2] = useState('')
  const [location, setLocation] = useState<GeoLocation | null>(null)
  const [description, setDescription] = useState('')
  const [requestedDate, setRequestedDate] = useState('')
  const [requestedTime, setRequestedTime] = useState('')
  const [estimatedDurationMinutes, setEstimatedDurationMinutes] = useState(120)
  const [suggestedPrice, setSuggestedPrice] = useState(30)
  const [showPriceToCleaners, setShowPriceToCleaners] = useState(true) // Default: show price
  const [requirements, setRequirements] = useState<string[]>([])
  const [requirementInput, setRequirementInput] = useState('')

  useEffect(() => {
    if (!loading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'client') {
      router.push('/')
      return
    }

    // Fetch user's most recent job to pre-populate address
    const fetchRecentAddress = async () => {
      if (!userData?.id) return

      try {
        const jobsQuery = query(
          collection(db, 'jobs'),
          where('clientId', '==', userData.id),
          orderBy('createdAt', 'desc'),
          limit(1)
        )

        const snapshot = await getDocs(jobsQuery)

        if (!snapshot.empty) {
          const mostRecentJob = snapshot.docs[0].data()

          // Pre-populate address fields if they exist
          if (mostRecentJob.postcode) {
            setPostcode(mostRecentJob.postcode)
          }
          if (mostRecentJob.addressLine1) {
            setAddressLine1(mostRecentJob.addressLine1)
          }
          if (mostRecentJob.addressLine2) {
            setAddressLine2(mostRecentJob.addressLine2 || '')
          }
          if (mostRecentJob.location) {
            setLocation({
              latitude: mostRecentJob.location.latitude,
              longitude: mostRecentJob.location.longitude,
            })
          }
        }
      } catch (error) {
        console.error('Error fetching recent address:', error)
        // Silently fail - user can still enter address manually
      }
    }

    fetchRecentAddress()
  }, [userData, loading, router])

  const handlePostcodeSelect = (result: PostcodeResult) => {
    setLocation({
      latitude: result.latitude,
      longitude: result.longitude,
    })

    // Auto-populate address fields from postcode data
    // Only fill if fields are empty to avoid overwriting user input
    if (!addressLine1 && result.town) {
      setAddressLine1(result.town)
    }
    if (!addressLine2 && result.district) {
      setAddressLine2(result.district)
    }

    toast.success('✓ Address auto-populated from postcode!')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!location) {
      toast.error('Please select a valid UK postcode')
      return
    }

    if (!userData) {
      toast.error('Please login first')
      return
    }

    setSubmitting(true)

    try {
      const fullAddress = [addressLine1, addressLine2, postcode]
        .filter(Boolean)
        .join(', ')

      // Extract time from datetime-local if it exists
      const dateTime = new Date(requestedDate)
      const timeString = requestedTime || dateTime.toTimeString().slice(0, 5)

      await addDoc(collection(db, 'jobs'), {
        clientId: userData.id,
        clientName: userData.fullName,
        clientEmail: userData.email,
        clientPhone: userData.phoneNumber || null,
        jobType,
        priority,
        status: 'pending',
        address: fullAddress,
        postcode,
        addressLine1,
        addressLine2: addressLine2 || null,
        location: {
          latitude: location!.latitude,
          longitude: location!.longitude,
          geopoint: {
            latitude: location!.latitude,
            longitude: location!.longitude,
          },
        },
        description,
        requestedDate: dateTime,
        requestedTime: timeString,
        estimatedDurationMinutes,
        suggestedPrice,
        showPriceToCleaners, // Client's choice to show/hide price
        requirements: requirements.length > 0 ? requirements : [],
        photos: [],
        completionPhotos: [],
        notifiedCleaners: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      toast.success('Job posted successfully!')
      router.push('/client/dashboard')
    } catch (error) {
      console.error('Error posting job:', error)
      toast.error('Failed to post job')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-teal-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-teal-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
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
            <Link href="/client/dashboard" className="text-teal-600 hover:text-teal-700 font-semibold flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">Post a Job</h1>
          <p className="text-gray-600 mt-2 font-medium">Fill in the details for your cleaning job</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Job Type */}
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-teal-100">
            <label className="block text-sm font-semibold text-gray-700 mb-4">
              Job Type <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[
                { type: 'home', emoji: '🏠', label: 'Home', subtitle: 'Cleaning' },
                { type: 'office', emoji: '🏢', label: 'Office', subtitle: 'Cleaning' },
                { type: 'deepClean', emoji: '✨', label: 'Deep', subtitle: 'Clean' },
                { type: 'moveInOut', emoji: '📦', label: 'Move', subtitle: 'In/Out' },
                { type: 'postConstruction', emoji: '🏗️', label: 'Post', subtitle: 'Construction' },
                { type: 'other', emoji: '🔧', label: 'Other', subtitle: 'Custom' },
              ].map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => setJobType(item.type as JobType)}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    jobType === item.type
                      ? 'border-teal-500 bg-gradient-to-br from-teal-50 to-cyan-50 shadow-lg'
                      : 'border-gray-200 hover:border-teal-300 hover:shadow-md'
                  }`}
                >
                  <div className="text-3xl mb-2">{item.emoji}</div>
                  <div className="font-bold text-gray-900">{item.label}</div>
                  <div className="text-xs text-gray-500 mt-1">{item.subtitle}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Priority */}
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-teal-100">
            <label className="block text-sm font-semibold text-gray-700 mb-4">
              Priority <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPriority('instant')}
                className={`p-4 rounded-xl border-2 transition-all ${
                  priority === 'instant'
                    ? 'border-amber-500 bg-gradient-to-br from-amber-50 to-orange-50 shadow-lg'
                    : 'border-gray-200 hover:border-amber-300 hover:shadow-md'
                }`}
              >
                <div className="text-3xl mb-2">⚡</div>
                <div className="font-bold text-gray-900">Instant</div>
                <div className="text-xs text-gray-500 mt-1">ASAP</div>
              </button>
              <button
                type="button"
                onClick={() => setPriority('scheduled')}
                className={`p-4 rounded-xl border-2 transition-all ${
                  priority === 'scheduled'
                    ? 'border-teal-500 bg-gradient-to-br from-teal-50 to-cyan-50 shadow-lg'
                    : 'border-gray-200 hover:border-teal-300 hover:shadow-md'
                }`}
              >
                <div className="text-3xl mb-2">📅</div>
                <div className="font-bold text-gray-900">Scheduled</div>
                <div className="text-xs text-gray-500 mt-1">Plan ahead</div>
              </button>
            </div>
          </div>

          {/* Address Section */}
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-teal-100 space-y-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Location Details</h3>

            {/* Auto-populated notice */}
            {postcode && addressLine1 && (
              <div className="bg-teal-50 border border-teal-200 rounded-lg p-3 flex items-start gap-2">
                <svg className="w-5 h-5 text-teal-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <div className="flex-1 text-sm text-teal-800">
                  <span className="font-semibold">Address auto-populated from your last job.</span>
                  <span className="block text-teal-700 mt-1">You can edit these fields if needed.</span>
                </div>
              </div>
            )}

            <PostcodeAutocomplete
              value={postcode}
              onChange={setPostcode}
              onSelect={handlePostcodeSelect}
              required
            />

            <div>
              <label htmlFor="addressLine1" className="block text-sm font-semibold text-gray-700 mb-2">
                Street Address / Town <span className="text-red-500">*</span>
              </label>
              <input
                id="addressLine1"
                type="text"
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white placeholder:text-gray-400"
                placeholder="e.g., 123 High Street or Westminster"
                style={{ color: '#111827' }}
              />
            </div>

            <div>
              <label htmlFor="addressLine2" className="block text-sm font-semibold text-gray-700 mb-2">
                Building/Flat (Optional)
              </label>
              <input
                id="addressLine2"
                type="text"
                value={addressLine2}
                onChange={(e) => setAddressLine2(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white placeholder:text-gray-400"
                placeholder="e.g., Flat 4, Building B"
                style={{ color: '#111827' }}
              />
            </div>
          </div>

          {/* Job Details Section */}
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-teal-100 space-y-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Job Details</h3>

            <div>
              <label htmlFor="description" className="block text-sm font-semibold text-gray-700 mb-2">
                Job Description <span className="text-red-500">*</span>
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={4}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white placeholder:text-gray-400"
                placeholder="Please describe what needs to be cleaned..."
                style={{ color: '#111827' }}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Requirements (Optional)
              </label>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={requirementInput}
                    onChange={(e) => setRequirementInput(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        if (requirementInput.trim()) {
                          setRequirements([...requirements, requirementInput.trim()])
                          setRequirementInput('')
                        }
                      }
                    }}
                    className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white placeholder:text-gray-400"
                    placeholder="e.g., Detergents, Buckets, etc."
                    style={{ color: '#111827' }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (requirementInput.trim()) {
                        setRequirements([...requirements, requirementInput.trim()])
                        setRequirementInput('')
                      }
                    }}
                    className="px-6 py-3 bg-gradient-to-r from-teal-600 to-cyan-600 text-white rounded-xl font-bold hover:shadow-lg transition-all"
                  >
                    Add
                  </button>
                </div>
                {requirements.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {requirements.map((req, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-2 px-3 py-1 bg-teal-100 text-teal-900 rounded-full"
                      >
                        <span className="text-sm font-medium">{req}</span>
                        <button
                          type="button"
                          onClick={() => setRequirements(requirements.filter((_, i) => i !== index))}
                          className="text-teal-700 hover:text-teal-900 font-bold"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="requestedDate" className="block text-sm font-semibold text-gray-700 mb-2">
                Requested Date & Time <span className="text-red-500">*</span>
              </label>
              <input
                id="requestedDate"
                type="datetime-local"
                value={requestedDate}
                onChange={(e) => setRequestedDate(e.target.value)}
                required
                min={new Date().toISOString().slice(0, 16)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white"
                style={{ color: '#111827', colorScheme: 'light' }}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="duration" className="block text-sm font-semibold text-gray-700 mb-2">
                  Duration (minutes) <span className="text-red-500">*</span>
                </label>
                <input
                  id="duration"
                  type="number"
                  value={estimatedDurationMinutes}
                  onChange={(e) => setEstimatedDurationMinutes(parseInt(e.target.value))}
                  required
                  min="30"
                  step="30"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white"
                  style={{ color: '#111827' }}
                />
              </div>

              <div>
                <label htmlFor="price" className="block text-sm font-semibold text-gray-700 mb-2">
                  Price (£) <span className="text-red-500">*</span>
                </label>
                <input
                  id="price"
                  type="number"
                  value={suggestedPrice}
                  onChange={(e) => setSuggestedPrice(parseFloat(e.target.value))}
                  required
                  min="10"
                  step="5"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white"
                  style={{ color: '#111827' }}
                />

                {/* Price Disclosure Toggle */}
                <div className="mt-3 flex items-start gap-3 p-3 bg-teal-50 border border-teal-200 rounded-lg">
                  <input
                    id="showPrice"
                    type="checkbox"
                    checked={showPriceToCleaners}
                    onChange={(e) => setShowPriceToCleaners(e.target.checked)}
                    className="mt-1 w-5 h-5 text-teal-600 border-gray-300 rounded focus:ring-teal-500"
                  />
                  <label htmlFor="showPrice" className="flex-1 text-sm text-gray-700 cursor-pointer">
                    <span className="font-semibold">Show price to cleaners</span>
                    <p className="text-xs text-gray-600 mt-1">
                      When unchecked, cleaners won't see the job price until after they pay the £10 access fee. This allows you to negotiate the price directly.
                    </p>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting || !location}
            className="w-full bg-gradient-to-r from-teal-600 to-cyan-600 text-white py-4 rounded-xl font-bold text-lg hover:shadow-2xl hover:scale-[1.02] transition-all disabled:opacity-50 disabled:hover:scale-100"
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Posting Job...
              </span>
            ) : (
              'Post Job'
            )}
          </button>
        </form>
      </main>
    </div>
  )
}
