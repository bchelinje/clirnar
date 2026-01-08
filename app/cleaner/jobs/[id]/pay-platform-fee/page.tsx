'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase/config'
import { Job } from '@/lib/types'
import { useAuth } from '@/lib/hooks/useAuth'
import toast from 'react-hot-toast'
import Link from 'next/link'
import { formatJobType } from '@/lib/utils/formatters'

export default function PayPlatformFeePage() {
  const params = useParams()
  const router = useRouter()
  const { user, userData } = useAuth()
  const [job, setJob] = useState<Job | null>(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    if (!user || userData?.role !== 'cleaner') {
      router.push('/auth/login')
      return
    }

    const fetchJob = async () => {
      try {
        const jobDoc = await getDoc(doc(db, 'jobs', params.id as string))
        if (jobDoc.exists()) {
          const jobData = {
            id: jobDoc.id,
            ...jobDoc.data(),
            createdAt: jobDoc.data().createdAt?.toDate() || new Date(),
            updatedAt: jobDoc.data().updatedAt?.toDate() || new Date(),
            requestedDate: jobDoc.data().requestedDate?.toDate() || new Date(),
            acceptedAt: jobDoc.data().acceptedAt?.toDate(),
            completedAt: jobDoc.data().completedAt?.toDate(),
            paidAt: jobDoc.data().paidAt?.toDate(),
          } as Job
          setJob(jobData)
        } else {
          toast.error('Job not found')
          router.push('/cleaner/available-jobs')
        }
      } catch (error) {
        console.error('Error fetching job:', error)
        toast.error('Failed to load job details')
      } finally {
        setLoading(false)
      }
    }

    fetchJob()
  }, [params.id, user, userData, router])

  const handlePayment = async () => {
    if (!job || !userData) return

    setProcessing(true)

    try {
      // TODO: Integrate with Stripe to process the platform fee payment
      // For now, we'll simulate the payment process

      // Simulate payment processing delay
      await new Promise((resolve) => setTimeout(resolve, 2000))

      // Update the job with payment information
      await updateDoc(doc(db, 'jobs', job.id), {
        cleanerPaidPlatformFee: true,
        cleanerPlatformFeePaidAt: new Date(),
        // TODO: Add actual Stripe payment intent ID
        cleanerPlatformFeeIntentId: `temp_${Date.now()}`,
        status: 'accepted',
        cleanerId: userData.id,
        cleanerName: userData.fullName,
        cleanerProfilePicture: userData.profilePicture || userData.photoUrl || null,
        acceptedAt: new Date(),
        updatedAt: new Date(),
      })

      toast.success('Payment successful! Job accepted.')
      router.push('/cleaner/dashboard')
    } catch (error) {
      console.error('Error processing payment:', error)
      toast.error('Payment failed. Please try again.')
    } finally {
      setProcessing(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-cyan-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-12 w-12 border-4 border-teal-600 border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-gray-600">Loading payment details...</p>
        </div>
      </div>
    )
  }

  if (!job) {
    return null
  }

  const platformFee = job.cleanerPlatformFeeAmount || 0

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-cyan-50 to-blue-50 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-600 to-cyan-600 text-white p-6 shadow-lg">
        <div className="max-w-4xl mx-auto">
          <Link
            href="/cleaner/available-jobs"
            className="inline-flex items-center gap-2 text-white/90 hover:text-white mb-4 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Available Jobs
          </Link>
          <h1 className="text-3xl font-bold mb-2">Platform Fee Payment</h1>
          <p className="text-white/90">Complete payment to accept this job</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Payment Info Card */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden mb-6">
          {/* Cash Payment Badge */}
          <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white p-4">
            <div className="flex items-center gap-3">
              <div className="text-4xl">💵</div>
              <div>
                <div className="font-bold text-lg">Cash Payment Job</div>
                <div className="text-sm text-white/90">
                  You'll receive cash directly from the client
                </div>
              </div>
            </div>
          </div>

          {/* Job Details */}
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Job Details</h2>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="text-2xl">🏠</div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-700">Job Type</div>
                  <div className="text-gray-900">{formatJobType(job.jobType)}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="text-2xl">📍</div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-700">Location</div>
                  <div className="text-gray-900">{job.address}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="text-2xl">💰</div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-700">Job Price</div>
                  <div className="text-gray-900 text-2xl font-bold">£{job.suggestedPrice.toFixed(2)}</div>
                  <div className="text-sm text-gray-500 mt-1">You'll collect this in cash from the client</div>
                </div>
              </div>
            </div>
          </div>

          {/* Platform Fee Breakdown */}
          <div className="p-6 bg-teal-50">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Platform Fee</h2>
            <div className="space-y-3">
              <div className="bg-white rounded-xl p-4 border-2 border-teal-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-gray-700 font-semibold">Job Amount</span>
                  <span className="text-gray-900 font-bold">£{job.suggestedPrice.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-200">
                  <span className="text-gray-700 font-semibold">Platform Fee (10%)</span>
                  <span className="text-teal-700 font-bold">£{platformFee.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-gray-900">You'll Receive in Cash</span>
                  <span className="text-2xl font-bold text-green-600">
                    £{(job.suggestedPrice - platformFee).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Info Box */}
              <div className="bg-teal-50 border-2 border-teal-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <svg className="w-6 h-6 text-teal-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  <div className="flex-1">
                    <div className="font-bold text-teal-900 mb-1">How it works:</div>
                    <ul className="text-sm text-teal-800 space-y-1 list-disc list-inside">
                      <li>Pay the platform fee now to accept this job</li>
                      <li>Complete the job as scheduled</li>
                      <li>Collect £{(job.suggestedPrice - platformFee).toFixed(2)} in cash from the client</li>
                      <li>Mark the job as complete in the app</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Section */}
          <div className="p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Payment Method</h2>

            {/* Placeholder for Stripe Payment */}
            <div className="bg-gray-50 border-2 border-gray-200 rounded-xl p-6 mb-6">
              <div className="text-center text-gray-500 mb-4">
                <svg className="w-16 h-16 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
                <p className="font-semibold text-gray-700">Stripe Payment Integration</p>
                <p className="text-sm text-gray-500 mt-1">
                  Secure payment processing will be integrated here
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                onClick={() => router.push('/cleaner/available-jobs')}
                className="flex-1 px-6 py-4 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-all"
                disabled={processing}
              >
                Cancel
              </button>
              <button
                onClick={handlePayment}
                disabled={processing}
                className="flex-1 px-6 py-4 bg-gradient-to-r from-teal-600 to-cyan-600 text-white rounded-xl font-bold hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {processing ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
                    Processing...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                    Pay £{platformFee.toFixed(2)} & Accept Job
                  </span>
                )}
              </button>
            </div>

            {/* Security Notice */}
            <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-500">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
              <span>Secured by Stripe - Your payment information is safe</span>
            </div>
          </div>
        </div>

        {/* Help Section */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="font-bold text-gray-900 mb-3">Need Help?</h3>
          <p className="text-gray-600 text-sm mb-4">
            If you have questions about the platform fee or this payment, please contact our support team.
          </p>
          <button className="text-teal-600 font-semibold text-sm hover:text-teal-700 transition-colors">
            Contact Support →
          </button>
        </div>
      </div>
    </div>
  )
}
