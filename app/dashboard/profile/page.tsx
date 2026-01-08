'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/hooks/useAuth'
import { db, auth } from '@/lib/firebase/config'
import { doc, updateDoc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import toast from 'react-hot-toast'
import NotificationsDrawer from '@/components/NotificationsDrawer'
import ProfilePictureUpload from '@/components/ProfilePictureUpload'

export default function ProfilePage() {
  const router = useRouter()
  const { userData, loading, refreshUserData } = useAuth()

  const [fullName, setFullName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [bio, setBio] = useState('')
  const [availability, setAvailability] = useState<string[]>([])
  const [serviceRadiusMiles, setServiceRadiusMiles] = useState(10)
  const [saving, setSaving] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)

  useEffect(() => {
    if (!loading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData) {
      setFullName(userData.fullName || '')
      setPhoneNumber(userData.phoneNumber || '')

      if (userData.role === 'cleaner' && userData.cleanerProfile) {
        setBio(userData.cleanerProfile.bio || '')
        setAvailability(userData.cleanerProfile.availability || [])
        setServiceRadiusMiles(userData.cleanerProfile.serviceRadiusMiles || 10)
      }
    }
  }, [userData, loading, router])

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

  const toggleDay = (day: string) => {
    if (availability.includes(day)) {
      setAvailability(availability.filter(d => d !== day))
    } else {
      setAvailability([...availability, day])
    }
  }

  const handleSave = async () => {
    if (!userData) {
      toast.error('User data not loaded')
      return
    }

    if (!userData.id) {
      toast.error('User ID is missing')
      return
    }

    setSaving(true)
    try {
      const updates: any = {
        fullName,
        phoneNumber: phoneNumber || null,
        updatedAt: new Date(),
      }

      if (userData.role === 'cleaner') {
        updates.cleanerProfile = {
          ...userData.cleanerProfile,
          bio,
          availability,
          serviceRadiusMiles,
        }
      }

      await updateDoc(doc(db, 'users', userData.id), updates)

      // Refresh user data to show updated values
      await refreshUserData()

      toast.success('Profile updated successfully!')
    } catch (error: any) {
      console.error('Error updating profile:', error)
      if (error?.code === 'permission-denied') {
        toast.error('Permission denied. Check Firebase security rules.')
      } else if (error?.code === 'not-found') {
        toast.error('User document not found in database.')
      } else {
        toast.error(`Failed to update profile: ${error?.message || 'Unknown error'}`)
      }
    } finally {
      setSaving(false)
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

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-teal-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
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

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Header */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border-2 border-teal-100 p-8 mb-6 hover:shadow-xl transition-shadow">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-full flex items-center justify-center text-white text-4xl font-bold font-display shadow-lg">
              {userData?.fullName?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="flex-1">
              <h1 className="text-3xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">{userData?.fullName}</h1>
              <p className="text-gray-600 mt-1 font-medium">{userData?.email}</p>
              <div className="flex items-center gap-3 mt-3 flex-wrap">
                <span className="px-3 py-1 bg-gradient-to-r from-teal-100 to-cyan-100 text-teal-700 rounded-full text-sm font-semibold">
                  {userData?.role?.charAt(0).toUpperCase()}{userData?.role?.slice(1)}
                </span>
                {userData?.role === 'cleaner' && userData?.cleanerProfile && (
                  <>
                    <span className="px-3 py-1 bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-700 rounded-full text-sm font-semibold">
                      {userData.cleanerProfile.level?.toUpperCase()}
                    </span>
                    <span className="px-3 py-1 bg-gradient-to-r from-green-100 to-emerald-100 text-green-700 rounded-full text-sm font-semibold">
                      ⭐ {userData.cleanerProfile.rating || 0} / 5
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Basic Information */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border-2 border-teal-100 p-8 mb-6 hover:shadow-xl transition-shadow">
          <h2 className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent mb-6">Basic Information</h2>

          <div className="space-y-6">
            {/* Profile Picture Upload */}
            {userData?.id && (
              <div className="pb-6 border-b border-gray-200">
                <ProfilePictureUpload
                  userId={userData.id}
                  currentPhotoUrl={userData.profilePicture || userData.photoUrl}
                  onUploadSuccess={refreshUserData}
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-3 border-2 border-teal-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white"
                placeholder="John Doe"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full px-4 py-3 border-2 border-teal-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white"
                placeholder="07123 456789"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={userData?.email || ''}
                disabled
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
              />
              <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                Email cannot be changed
              </p>
            </div>
          </div>
        </div>

        {/* Cleaner-specific fields */}
        {userData?.role === 'cleaner' && (
          <>
            {/* Bio */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border-2 border-teal-100 p-8 mb-6 hover:shadow-xl transition-shadow">
              <h2 className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent mb-6">About Me</h2>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={4}
                className="w-full px-4 py-3 border-2 border-teal-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white"
                placeholder="Tell clients about yourself and your experience..."
              />
            </div>

            {/* Availability */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border-2 border-teal-100 p-8 mb-6 hover:shadow-xl transition-shadow">
              <h2 className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent mb-6">Availability</h2>
              <p className="text-gray-600 mb-4 font-medium">Select the days you're available to work</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {days.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`p-3 rounded-lg border-2 font-semibold transition-all ${
                      availability.includes(day)
                        ? 'border-teal-500 bg-gradient-to-r from-teal-50 to-cyan-50 text-teal-700 shadow-md'
                        : 'border-gray-300 bg-white text-gray-700 hover:border-teal-300 hover:bg-teal-50'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            {/* Service Radius */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border-2 border-teal-100 p-8 mb-6 hover:shadow-xl transition-shadow">
              <h2 className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent mb-6">Service Radius</h2>
              <p className="text-gray-600 mb-4 font-medium">How far are you willing to travel for jobs?</p>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="1"
                  max="50"
                  value={serviceRadiusMiles}
                  onChange={(e) => setServiceRadiusMiles(parseInt(e.target.value))}
                  className="flex-1 accent-teal-600"
                />
                <span className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent w-32 text-right">
                  {serviceRadiusMiles} miles
                </span>
              </div>
            </div>

            {/* Stats */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border-2 border-teal-100 p-8 mb-6 hover:shadow-xl transition-shadow">
              <h2 className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent mb-6">Statistics</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-teal-50 to-cyan-50 p-6 rounded-xl border border-teal-200">
                  <div className="text-gray-600 text-sm font-semibold">Total Jobs</div>
                  <div className="text-4xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent mt-2">
                    {userData?.cleanerProfile?.totalJobs || 0}
                  </div>
                </div>
                <div className="bg-gradient-to-br from-cyan-50 to-teal-50 p-6 rounded-xl border border-cyan-200">
                  <div className="text-gray-600 text-sm font-semibold">Total Reviews</div>
                  <div className="text-4xl font-bold font-display bg-gradient-to-r from-cyan-600 to-teal-600 bg-clip-text text-transparent mt-2">
                    {userData?.cleanerProfile?.totalReviews || 0}
                  </div>
                </div>
                <div className="bg-gradient-to-br from-amber-50 to-yellow-50 p-6 rounded-xl border border-amber-200">
                  <div className="text-gray-600 text-sm font-semibold">Average Rating</div>
                  <div className="text-4xl font-bold font-display bg-gradient-to-r from-amber-600 to-yellow-600 bg-clip-text text-transparent mt-2">
                    {userData?.cleanerProfile?.rating?.toFixed(1) || '0.0'}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Save Button */}
        <div className="flex items-center gap-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-gradient-to-r from-teal-600 to-cyan-600 text-white px-8 py-3 rounded-xl font-bold font-display hover:shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Saving...
              </span>
            ) : (
              'Save Changes'
            )}
          </button>
          <Link
            href={userData?.role === 'cleaner' ? '/cleaner/dashboard' : '/client/dashboard'}
            className="text-gray-600 hover:text-teal-600 font-semibold transition-colors"
          >
            Cancel
          </Link>
        </div>
      </main>

      {/* Notifications Drawer */}
      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />
    </div>
  )
}
