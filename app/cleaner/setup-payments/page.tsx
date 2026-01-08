'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { doc, updateDoc } from 'firebase/firestore'
import Link from 'next/link'
import toast from 'react-hot-toast'

function SetupPaymentsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { userData, loading: authLoading } = useAuth()
  const [loading, setLoading] = useState(false)
  const [accountStatus, setAccountStatus] = useState<'not_setup' | 'incomplete' | 'active'>('not_setup')

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'cleaner') {
      router.push('/')
      return
    }

    // Check if returning from Stripe onboarding
    const success = searchParams.get('success')
    const refresh = searchParams.get('refresh')

    if (success === 'true') {
      toast.success('Payment setup completed!')
      checkAccountStatus()
    } else if (refresh === 'true') {
      toast.info('Please complete your payment setup')
    }

    if (userData?.stripeAccountId) {
      checkAccountStatus()
    }
  }, [userData, authLoading, router, searchParams])

  const checkAccountStatus = async () => {
    if (!userData?.stripeAccountId) return

    try {
      const response = await fetch('/api/stripe/check-account-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId: userData.stripeAccountId }),
      })

      const data = await response.json()

      if (data.detailsSubmitted && data.chargesEnabled && data.payoutsEnabled) {
        setAccountStatus('active')
      } else if (data.detailsSubmitted) {
        setAccountStatus('incomplete')
      } else {
        setAccountStatus('not_setup')
      }
    } catch (error) {
      console.error('Error checking account status:', error)
    }
  }

  const handleSetupPayments = async () => {
    setLoading(true)

    try {
      let accountId = userData?.stripeAccountId

      // Create account if doesn't exist
      if (!accountId) {
        const createResponse = await fetch('/api/stripe/create-connect-account', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: userData?.email,
            userId: userData?.id,
          }),
        })

        const createData = await createResponse.json()
        accountId = createData.accountId

        // Save to Firestore
        await updateDoc(doc(db, 'users', userData!.id), {
          stripeAccountId: accountId,
        })
      }

      // Create account link for onboarding
      const linkResponse = await fetch('/api/stripe/create-account-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId }),
      })

      const linkData = await linkResponse.json()

      // Redirect to Stripe onboarding
      window.location.href = linkData.url
    } catch (error: any) {
      console.error('Error setting up payments:', error)
      toast.error('Failed to setup payments')
    } finally {
      setLoading(false)
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link href="/cleaner/dashboard" className="text-2xl font-bold text-primary">
              Clirnar
            </Link>
            <Link href="/cleaner/dashboard" className="text-gray-600 hover:text-gray-900">
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="text-center mb-8">
            <div className="text-6xl mb-4">💳</div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Payment Setup</h1>
            <p className="text-gray-600">
              Connect your bank account to receive payments for completed jobs
            </p>
          </div>

          {/* Status Display */}
          {accountStatus === 'active' ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
              <div className="flex items-center gap-3">
                <span className="text-3xl">✅</span>
                <div>
                  <h3 className="font-semibold text-green-900 text-lg">Payments Active</h3>
                  <p className="text-green-700 text-sm mt-1">
                    Your payment account is fully set up and ready to receive earnings!
                  </p>
                </div>
              </div>
            </div>
          ) : accountStatus === 'incomplete' ? (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-6">
              <div className="flex items-center gap-3">
                <span className="text-3xl">⚠️</span>
                <div>
                  <h3 className="font-semibold text-yellow-900 text-lg">Setup Incomplete</h3>
                  <p className="text-yellow-700 text-sm mt-1">
                    Please complete your payment setup to start receiving earnings
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
              <div className="flex items-center gap-3">
                <span className="text-3xl">💡</span>
                <div>
                  <h3 className="font-semibold text-blue-900 text-lg">Not Set Up</h3>
                  <p className="text-blue-700 text-sm mt-1">
                    Set up your payment account to start earning from completed jobs
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* How it Works */}
          <div className="mb-8">
            <h3 className="font-semibold text-lg mb-4">How It Works</h3>
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-semibold">
                  1
                </div>
                <div>
                  <h4 className="font-medium">Connect Your Bank Account</h4>
                  <p className="text-sm text-gray-600">
                    We use Stripe to securely connect your bank account
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-semibold">
                  2
                </div>
                <div>
                  <h4 className="font-medium">Complete Jobs</h4>
                  <p className="text-sm text-gray-600">
                    Accept and complete cleaning jobs from clients
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-semibold">
                  3
                </div>
                <div>
                  <h4 className="font-medium">Get Paid Automatically</h4>
                  <p className="text-sm text-gray-600">
                    Receive 85% of the job price directly to your bank (platform keeps 15% commission)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Breakdown Example */}
          <div className="bg-gray-50 p-6 rounded-lg mb-8">
            <h4 className="font-semibold mb-3">Payment Example</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Job Price:</span>
                <span className="font-semibold">£100.00</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Platform Fee (15%):</span>
                <span className="text-red-600">-£15.00</span>
              </div>
              <div className="border-t pt-2 mt-2">
                <div className="flex justify-between text-lg">
                  <span className="font-semibold">You Receive:</span>
                  <span className="font-bold text-green-600">£85.00</span>
                </div>
              </div>
            </div>
          </div>

          {/* Security Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex gap-3">
              <span className="text-xl">🔒</span>
              <div className="text-sm">
                <p className="text-blue-900 font-medium mb-1">Your data is secure</p>
                <p className="text-blue-800">
                  We use Stripe, a trusted payment processor used by millions of businesses worldwide. Your banking details are encrypted and never stored on our servers.
                </p>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <button
            onClick={handleSetupPayments}
            disabled={loading || accountStatus === 'active'}
            className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading
              ? 'Redirecting...'
              : accountStatus === 'active'
              ? 'Payment Setup Complete'
              : accountStatus === 'incomplete'
              ? 'Complete Payment Setup'
              : 'Set Up Payments'}
          </button>

          {accountStatus === 'active' && (
            <Link
              href="/cleaner/dashboard"
              className="block text-center mt-4 text-primary font-semibold hover:underline"
            >
              Return to Dashboard
            </Link>
          )}
        </div>
      </main>
    </div>
  )
}

export default function SetupPaymentsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      }
    >
      <SetupPaymentsContent />
    </Suspense>
  )
}
