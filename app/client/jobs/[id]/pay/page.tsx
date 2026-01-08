'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { loadStripe } from '@stripe/stripe-js'
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'
import { Job } from '@/lib/types'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { formatJobType } from '@/lib/utils/formatters'

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)

function PaymentForm({ job, clientSecret }: { job: Job; clientSecret: string }) {
  const stripe = useStripe()
  const elements = useElements()
  const router = useRouter()
  const [processing, setProcessing] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!stripe || !elements) return

    setProcessing(true)

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/client/dashboard?payment=success`,
        },
        redirect: 'if_required',
      })

      if (error) {
        toast.error(error.message || 'Payment failed')
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Update job in Firestore immediately
        try {
          await updateDoc(doc(db, 'jobs', job.id), {
            isPaid: true,
            paymentIntentId: paymentIntent.id,
            paidAt: new Date(),
            paymentStatus: 'succeeded',
            updatedAt: new Date(),
          })

          toast.success('Payment successful!')
          router.push('/client/dashboard')
        } catch (updateError) {
          console.error('Error updating job:', updateError)
          // Payment succeeded but job update failed
          toast.success('Payment successful! Refreshing...')
          router.push('/client/dashboard')
        }
      }
    } catch (err: any) {
      toast.error(err.message || 'Payment failed')
    } finally {
      setProcessing(false)
    }
  }

  const platformFee = job.suggestedPrice * 0.15
  const cleanerEarnings = job.suggestedPrice - platformFee

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Payment Summary */}
      <div className="bg-gray-50 p-6 rounded-lg">
        <h3 className="font-semibold text-lg mb-4">Payment Summary</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Job Price:</span>
            <span className="font-semibold">£{job.suggestedPrice.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Platform Fee (15%):</span>
            <span>£{platformFee.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Cleaner Receives:</span>
            <span className="text-green-600 font-semibold">£{cleanerEarnings.toFixed(2)}</span>
          </div>
          <div className="border-t pt-2 mt-2">
            <div className="flex justify-between text-lg">
              <span className="font-semibold">Total to Pay:</span>
              <span className="font-bold text-primary">£{job.suggestedPrice.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Escrow Protection Notice */}
      <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
        <div className="flex gap-3">
          <span className="text-2xl">🔒</span>
          <div>
            <h4 className="font-semibold text-blue-900 mb-1">Payment Protection</h4>
            <p className="text-sm text-blue-800">
              Your payment is held securely until the job is completed. The cleaner will only receive funds after marking the job as complete.
            </p>
          </div>
        </div>
      </div>

      {/* Test Mode Notice */}
      {process.env.NODE_ENV === 'development' && (
        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
          <p className="text-sm text-yellow-800">
            <strong>Test Mode:</strong> Use card <code className="bg-yellow-100 px-2 py-1 rounded">4000 0000 0000 0077</code> for instant payouts testing
          </p>
        </div>
      )}

      {/* Payment Element */}
      <div className="border rounded-lg p-4">
        <PaymentElement />
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={!stripe || processing}
        className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {processing ? 'Processing...' : `Pay £${job.suggestedPrice.toFixed(2)}`}
      </button>

      <p className="text-xs text-gray-500 text-center">
        By confirming payment, you agree to our Terms of Service and acknowledge that your payment will be held in escrow until job completion.
      </p>
    </form>
  )
}

export default function PaymentPage() {
  const router = useRouter()
  const params = useParams()
  const { userData, loading: authLoading } = useAuth()
  const [job, setJob] = useState<Job | null>(null)
  const [clientSecret, setClientSecret] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'client') {
      router.push('/')
      return
    }

    const fetchJobAndCreatePayment = async () => {
      try {
        const jobDoc = await getDoc(doc(db, 'jobs', params.id as string))
        if (!jobDoc.exists()) {
          toast.error('Job not found')
          router.push('/client/dashboard')
          return
        }

        const jobData = {
          id: jobDoc.id,
          ...jobDoc.data(),
          requestedDate: jobDoc.data().requestedDate?.toDate() || new Date(),
          createdAt: jobDoc.data().createdAt?.toDate() || new Date(),
          updatedAt: jobDoc.data().updatedAt?.toDate() || new Date(),
        } as Job

        // Check if already paid
        if (jobData.isPaid) {
          toast.error('This job has already been paid for')
          router.push('/client/dashboard')
          return
        }

        // Check if job is accepted
        if (jobData.status !== 'accepted') {
          toast.error('Job must be accepted before payment')
          router.push(`/client/jobs/${params.id}`)
          return
        }

        setJob(jobData)

        // Create payment intent
        const response = await fetch('/api/stripe/create-payment-intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: jobData.suggestedPrice,
            jobId: jobDoc.id,
            cleanerId: jobData.cleanerId,
          }),
        })

        const data = await response.json()
        setClientSecret(data.clientSecret)
      } catch (error) {
        console.error('Error:', error)
        toast.error('Failed to load payment')
        router.push('/client/dashboard')
      } finally {
        setLoading(false)
      }
    }

    if (userData) {
      fetchJobAndCreatePayment()
    }
  }, [userData, authLoading, router, params.id])

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!job || !clientSecret) {
    return <div>Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link href="/client/dashboard" className="text-2xl font-bold text-primary">
              Clirnar
            </Link>
            <Link href={`/client/jobs/${params.id}`} className="text-gray-600 hover:text-gray-900">
              ← Back to Job
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-md p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Pay for Job</h1>
          <p className="text-gray-600 mb-8">Complete your payment to confirm the booking</p>

          {/* Job Details */}
          <div className="mb-8 pb-8 border-b">
            <h3 className="font-semibold mb-3">Job Details</h3>
            <div className="space-y-2 text-sm">
              <p><strong>Type:</strong> {formatJobType(job.jobType)}</p>
              <p><strong>Location:</strong> {job.address}</p>
              <p><strong>Cleaner:</strong> {job.cleanerName}</p>
              <p><strong>Date:</strong> {job.requestedDate.toLocaleDateString('en-GB')}</p>
              <p><strong>Duration:</strong> {job.estimatedDurationMinutes} minutes</p>
            </div>
          </div>

          {/* Payment Form */}
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <PaymentForm job={job} clientSecret={clientSecret} />
          </Elements>
        </div>
      </main>
    </div>
  )
}
