'use client'

import { useState } from 'react'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { collection, addDoc } from 'firebase/firestore'
import { JobType, JobPriority } from '@/lib/types'
import toast from 'react-hot-toast'
import PostcodeAutocomplete from './PostcodeAutocomplete'
import RequirementsMultiSelect from './RequirementsMultiSelect'
import { PostcodeResult } from '@/lib/services/postcodeService'

interface PostJobDrawerProps {
  isOpen: boolean
  onClose: () => void
  onJobPosted?: () => void
}

export default function PostJobDrawer({ isOpen, onClose, onJobPosted }: PostJobDrawerProps) {
  const { userData } = useAuth()
  const [jobType, setJobType] = useState<JobType>('home')
  const [priority, setPriority] = useState<JobPriority>('scheduled')
  const [postcode, setPostcode] = useState('')
  const [address, setAddress] = useState('')
  const [addressLine1, setAddressLine1] = useState('')
  const [addressLine2, setAddressLine2] = useState('')
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null)
  const [description, setDescription] = useState('')
  const [requirements, setRequirements] = useState<string[]>([])
  const [requestedDate, setRequestedDate] = useState('')
  const [estimatedDurationMinutes, setEstimatedDurationMinutes] = useState(60)
  const [suggestedPrice, setSuggestedPrice] = useState(25)
  const [showPriceToCleaners, setShowPriceToCleaners] = useState(true) // Default: show price
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!userData) {
      toast.error('You must be logged in to post a job')
      return
    }

    if (!location) {
      toast.error('Please select a valid address')
      return
    }

    if (!addressLine1 && !address) {
      toast.error('Please enter an address')
      return
    }

    setLoading(true)

    try {
      // Build full address from available fields
      const fullAddress = address || [addressLine1, addressLine2, postcode].filter(Boolean).join(', ')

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
        addressLine2,
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
          geopoint: {
            latitude: location.latitude,
            longitude: location.longitude,
          },
        },
        description,
        requestedDate: new Date(requestedDate),
        estimatedDurationMinutes,
        suggestedPrice,
        showPriceToCleaners, // Client's choice to show/hide price
        requirements: requirements,
        photos: [],
        completionPhotos: [],
        notifiedCleaners: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      toast.success('Job posted successfully!')

      // Reset form
      setJobType('home')
      setPriority('scheduled')
      setPostcode('')
      setAddress('')
      setAddressLine1('')
      setAddressLine2('')
      setLocation(null)
      setDescription('')
      setRequirements([])
      setRequestedDate('')
      setEstimatedDurationMinutes(60)
      setSuggestedPrice(25)
      setShowPriceToCleaners(true)

      if (onJobPosted) onJobPosted()
      onClose()
    } catch (error) {
      console.error('Error posting job:', error)
      toast.error('Failed to post job')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed top-0 right-0 h-full w-full md:w-[600px] lg:w-[700px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-out flex flex-col">
        {/* Header */}
        <div className="flex-shrink-0 bg-gradient-to-r from-teal-600 to-cyan-600 p-6 text-white">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-3xl font-bold font-display">Post a Job</h2>
              <p className="text-teal-100 mt-1">Find the perfect cleaner for your needs</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-full transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Form Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Job Type Section */}
            <div className="bg-white p-5 rounded-2xl shadow-lg border border-teal-100">
              <label className="block text-sm font-semibold text-gray-700 mb-4">
                Job Type <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { type: 'home', emoji: '🏠', label: 'Home', subtitle: 'Cleaning' },
                  { type: 'office', emoji: '🏢', label: 'Office', subtitle: 'Cleaning' },
                  { type: 'deepClean', emoji: '✨', label: 'Deep', subtitle: 'Clean' },
                  { type: 'moveInOut', emoji: '📦', label: 'Move', subtitle: 'In/Out' },
                  { type: 'postConstruction', emoji: '🏗️', label: 'Post', subtitle: 'Construction' },
                  { type: 'other', emoji: '🔧', label: 'Other', subtitle: 'Services' },
                ].map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setJobType(item.type as JobType)}
                    className={`p-3 rounded-xl border-2 transition-all ${
                      jobType === item.type
                        ? 'border-teal-500 bg-gradient-to-br from-teal-50 to-cyan-50 shadow-lg'
                        : 'border-gray-200 hover:border-teal-300 hover:shadow-md'
                    }`}
                  >
                    <div className="text-3xl mb-1">{item.emoji}</div>
                    <div className="font-bold text-gray-900 text-sm">{item.label}</div>
                    <div className="text-xs text-gray-500">{item.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Priority Section */}
            <div className="bg-white p-5 rounded-2xl shadow-lg border border-teal-100">
              <label className="block text-sm font-semibold text-gray-700 mb-4">
                Priority <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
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
                  <div className="text-xs text-gray-500 mt-1">ASAP service</div>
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
                  <div className="text-xs text-gray-500 mt-1">Pick date & time</div>
                </button>
              </div>
            </div>

            {/* Location Details */}
            <div className="bg-white p-5 rounded-2xl shadow-lg border border-teal-100 space-y-4">
              <h3 className="text-sm font-semibold text-gray-700">Location Details</h3>

              <PostcodeAutocomplete
                value={postcode}
                onChange={setPostcode}
                onSelect={(result) => {
                  // Use formatted address from postcode.io
                  setAddress(result.formatted_address)
                  setLocation({
                    latitude: result.latitude,
                    longitude: result.longitude
                  })

                  // Auto-populate address fields from postcode data
                  // Only fill if fields are empty to avoid overwriting user input
                  if (!addressLine1 && result.town) {
                    setAddressLine1(result.town)
                  }
                  if (!addressLine2 && result.district) {
                    setAddressLine2(result.district)
                  }
                }}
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
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white"
                  placeholder="e.g., 123 High Street or Westminster"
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
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white"
                  placeholder="e.g., Flat 4, Building B"
                />
              </div>
            </div>

            {/* Job Details */}
            <div className="bg-white p-5 rounded-2xl shadow-lg border border-teal-100 space-y-4">
              <h3 className="text-sm font-semibold text-gray-700">Job Details</h3>

              <div>
                <label htmlFor="description" className="block text-sm font-semibold text-gray-700 mb-2">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  rows={4}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white"
                  placeholder="Describe the cleaning job..."
                />
              </div>

              {/* Requirements Multi-Select */}
              <RequirementsMultiSelect
                selectedRequirements={requirements}
                onChange={setRequirements}
              />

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
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="duration" className="block text-sm font-semibold text-gray-700 mb-2">
                    Duration (minutes) <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="duration"
                    type="number"
                    value={estimatedDurationMinutes || ''}
                    onChange={(e) => setEstimatedDurationMinutes(parseInt(e.target.value) || 0)}
                    required
                    min="15"
                    step="15"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="price" className="block text-sm font-semibold text-gray-700 mb-2">
                    Price (£) <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="price"
                    type="number"
                    value={suggestedPrice || ''}
                    onChange={(e) => setSuggestedPrice(parseFloat(e.target.value) || 0)}
                    required
                    min="10"
                    step="5"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white"
                  />
                </div>
              </div>

              {/* Price Disclosure Toggle */}
              <div className="flex items-start gap-3 p-4 bg-teal-50 border-2 border-teal-200 rounded-xl">
                <input
                  id="showPrice"
                  type="checkbox"
                  checked={showPriceToCleaners}
                  onChange={(e) => setShowPriceToCleaners(e.target.checked)}
                  className="mt-0.5 w-5 h-5 text-teal-600 border-gray-300 rounded focus:ring-teal-500"
                />
                <label htmlFor="showPrice" className="flex-1 text-sm text-gray-700 cursor-pointer">
                  <span className="font-semibold text-gray-900">Show price to cleaners</span>
                  <p className="text-xs text-gray-600 mt-1">
                    When unchecked, cleaners won't see the job price until after they pay the £10 access fee. This allows you to negotiate the price directly.
                  </p>
                </label>
              </div>
            </div>
          </form>
        </div>

        {/* Footer - Fixed at bottom */}
        <div className="flex-shrink-0 p-6 bg-gray-50 border-t border-gray-200">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 text-gray-700 font-semibold hover:bg-gray-200 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading || !location}
              className="flex-1 bg-gradient-to-r from-teal-600 to-cyan-600 text-white py-3 px-6 rounded-xl font-bold font-display hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Posting...
                </span>
              ) : (
                'Post Job'
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
