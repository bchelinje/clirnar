'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { collection, query, where, getDocs } from 'firebase/firestore'
import Link from 'next/link'
import toast from 'react-hot-toast'
import NotificationsDrawer from '@/components/NotificationsDrawer'

interface Referral {
  id: string
  referrerId: string
  referredUserId: string
  referredName: string
  status: 'pending' | 'completed' | 'rewarded'
  creditEarned: number
  createdAt: Date
}

export default function ReferralsPage() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [referrals, setReferrals] = useState<Referral[]>([])
  const [loading, setLoading] = useState(true)
  const [copySuccess, setCopySuccess] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [referralLink, setReferralLink] = useState('')

  const referralCode = userData?.referralCode || userData?.id?.substring(0, 8).toUpperCase()
  const totalCredits = userData?.totalCredits || 0

  useEffect(() => {
    if (typeof window !== 'undefined' && referralCode) {
      setReferralLink(`${window.location.origin}/auth/register?ref=${referralCode}`)
    }
  }, [referralCode])

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    const fetchReferrals = async () => {
      if (!userData) return

      try {
        const referralsQuery = query(
          collection(db, 'referrals'),
          where('referrerId', '==', userData.id)
        )

        const snapshot = await getDocs(referralsQuery)
        const refs = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
        })) as Referral[]

        setReferrals(refs)
      } catch (error: any) {
        console.error('Error fetching referrals:', error)
        // Don't show error toast if it's just that the collection doesn't exist yet
        if (error?.code !== 'permission-denied' && error?.message?.includes('index')) {
          // Index not found error - this is okay, just means no referrals yet
          setReferrals([])
        } else if (error?.code === 'permission-denied') {
          toast.error('Permission denied. Please check Firebase security rules.')
        } else {
          // Set empty referrals array on any other error
          setReferrals([])
        }
      } finally {
        setLoading(false)
      }
    }

    if (userData) {
      fetchReferrals()
    }
  }, [userData, authLoading, router])

  const handleCopyLink = () => {
    navigator.clipboard.writeText(referralLink)
    setCopySuccess(true)
    toast.success('Referral link copied!')
    setTimeout(() => setCopySuccess(false), 3000)
  }

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-teal-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  const pendingReferrals = referrals.filter((r) => r.status === 'pending')
  const completedReferrals = referrals.filter((r) => r.status === 'completed' || r.status === 'rewarded')
  const totalEarned = referrals.reduce((sum, r) => sum + (r.creditEarned || 0), 0)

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
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">🎁</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Refer & Earn</h1>
          <p className="text-gray-600">
            Invite friends and earn credits for every successful referral
          </p>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow text-center">
            <div className="text-3xl font-bold text-primary mb-1">£{totalCredits.toFixed(2)}</div>
            <div className="text-sm text-gray-600">Total Credits</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow text-center">
            <div className="text-3xl font-bold text-green-600 mb-1">{completedReferrals.length}</div>
            <div className="text-sm text-gray-600">Successful Referrals</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow text-center">
            <div className="text-3xl font-bold text-yellow-600 mb-1">£{totalEarned.toFixed(2)}</div>
            <div className="text-sm text-gray-600">Total Earned</div>
          </div>
        </div>

        {/* How it Works */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">How It Works</h2>
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-semibold">
                1
              </div>
              <div>
                <h3 className="font-medium">Share Your Link</h3>
                <p className="text-sm text-gray-600">
                  Send your unique referral link to friends who might need cleaning services or want to become cleaners
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-semibold">
                2
              </div>
              <div>
                <h3 className="font-medium">They Sign Up</h3>
                <p className="text-sm text-gray-600">
                  Your friend creates an account using your link and gets £5 welcome bonus
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-semibold">
                3
              </div>
              <div>
                <h3 className="font-medium">You Both Earn</h3>
                <p className="text-sm text-gray-600">
                  You get £5 when they join. Get £10 more when they complete their first job!
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Referral Link */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Your Referral Link</h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={referralLink}
              readOnly
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
            />
            <button
              onClick={handleCopyLink}
              className="bg-primary text-white px-6 py-2 rounded-lg font-semibold hover:bg-primary-600 transition"
            >
              {copySuccess ? '✓ Copied' : 'Copy'}
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">Your referral code: {referralCode}</p>
        </div>

        {/* Referrals List */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold">Your Referrals</h2>
          </div>
          <div className="divide-y">
            {referrals.length === 0 ? (
              <div className="p-12 text-center text-gray-500">
                <p className="text-4xl mb-2">👥</p>
                <p>No referrals yet</p>
                <p className="text-sm mt-2">Start sharing your link to earn credits!</p>
              </div>
            ) : (
              referrals.map((referral) => (
                <div key={referral.id} className="p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">{referral.referredName}</p>
                      <p className="text-sm text-gray-500">
                        {referral.createdAt.toLocaleDateString('en-GB')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-600">
                        +£{(referral.creditEarned || 0).toFixed(2)}
                      </p>
                      <span
                        className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                          referral.status === 'rewarded'
                            ? 'bg-green-100 text-green-800'
                            : referral.status === 'completed'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {referral.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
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
