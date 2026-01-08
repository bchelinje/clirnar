'use client'

import { useState } from 'react'
import { JOB_ACCESS_FEE } from '@/lib/utils/job-access'
import { formatJobType } from '@/lib/utils/formatters'
import toast from 'react-hot-toast'

interface Job {
  id: string
  jobType: string
  postcode: string
  suggestedPrice: number
  requestedDate: Date | { toDate: () => Date }
  description: string
  estimatedDurationMinutes: number
}

interface PayToAcceptJobModalProps {
  job: Job
  cleanerId: string
  onClose: () => void
  onSuccess: () => void
}

export default function PayToAcceptJobModal({
  job,
  cleanerId,
  onClose,
  onSuccess
}: PayToAcceptJobModalProps) {
  const [processing, setProcessing] = useState(false)

  const handlePayment = async () => {
    setProcessing(true)

    try {
      // Create Stripe Checkout session
      const response = await fetch('/api/payments/checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cleanerId,
          jobId: job.id,
          jobType: formatJobType(job.jobType),
          jobPrice: job.suggestedPrice
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Failed to create checkout session')
      }

      const { url } = await response.json()

      // Redirect to Stripe Checkout
      window.location.href = url
    } catch (error: any) {
      console.error('Payment error:', error)
      toast.error(error.message || 'Payment failed. Please try again.')
      setProcessing(false)
    }
  }

  const requestedDate = job.requestedDate instanceof Date
    ? job.requestedDate
    : job.requestedDate.toDate()

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 relative animate-in fade-in zoom-in duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Pay to Accept Job</h2>
          <p className="text-gray-600">
            Pay <span className="font-bold text-teal-600">£{JOB_ACCESS_FEE}</span> to unlock this job and contact the client
          </p>
        </div>

        {/* Job Summary */}
        <div className="bg-gradient-to-br from-teal-50 to-cyan-50 rounded-xl p-6 mb-6 border border-teal-200">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-700 font-medium">Job Type:</span>
              <span className="text-gray-900 font-bold capitalize">{job.jobType.replace(/([A-Z])/g, ' $1')}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-700 font-medium">Area:</span>
              <span className="text-gray-900 font-bold">{job.postcode}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-700 font-medium">Pay:</span>
              <span className="text-teal-600 font-bold text-lg">£{job.suggestedPrice}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-700 font-medium">Date:</span>
              <span className="text-gray-900 font-bold">
                {requestedDate.toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                })}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-700 font-medium">Duration:</span>
              <span className="text-gray-900 font-bold">{job.estimatedDurationMinutes} min</span>
            </div>
          </div>
        </div>

        {/* What You Get */}
        <div className="mb-6">
          <h3 className="font-bold text-gray-900 mb-3">What you get:</h3>
          <ul className="space-y-2">
            {[
              'Full client contact details',
              'Exact job address',
              'Ability to accept the job',
              'Direct communication with client'
            ].map((item, index) => (
              <li key={index} className="flex items-center gap-2 text-gray-700">
                <svg className="w-5 h-5 text-teal-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Payment Info */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-2">
            <svg className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div className="flex-1 text-sm text-amber-800">
              <span className="font-semibold">Note:</span> Payment is non-refundable. Client will handle payment for the job directly with you after completion.
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handlePayment}
            disabled={processing}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-teal-600 to-cyan-600 text-white rounded-xl font-bold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {processing ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Redirecting to checkout...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                  <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
                </svg>
                Pay £{JOB_ACCESS_FEE} with Card
              </span>
            )}
          </button>
        </div>

        {/* Test Mode Notice */}
        {process.env.NODE_ENV === 'development' && (
          <div className="mt-4 text-center text-xs text-gray-500">
            <span className="bg-gray-100 px-2 py-1 rounded">🧪 Test Mode - No real charges</span>
          </div>
        )}
      </div>
    </div>
  )
}
