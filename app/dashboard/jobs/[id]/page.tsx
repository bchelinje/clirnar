'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { Job } from '@/lib/types'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { formatJobType } from '@/lib/utils/formatters'

export default function JobDetailsPage() {
  const router = useRouter()
  const params = useParams()
  const { userData, loading: authLoading } = useAuth()
  const [job, setJob] = useState<Job | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    const fetchJob = async () => {
      try {
        const jobDoc = await getDoc(doc(db, 'jobs', params.id as string))
        if (!jobDoc.exists()) {
          toast.error('Job not found')
          router.push(userData?.role === 'client' ? '/client/dashboard' : '/cleaner/dashboard')
          return
        }

        const jobData = {
          id: jobDoc.id,
          ...jobDoc.data(),
          requestedDate: jobDoc.data().requestedDate?.toDate() || new Date(),
          createdAt: jobDoc.data().createdAt?.toDate() || new Date(),
          updatedAt: jobDoc.data().updatedAt?.toDate() || new Date(),
        } as Job

        setJob(jobData)
      } catch (error) {
        console.error('Error fetching job:', error)
        toast.error('Failed to load job')
      } finally {
        setLoading(false)
      }
    }

    if (userData) {
      fetchJob()
    }
  }, [userData, authLoading, router, params.id])

  const handleStartJob = async () => {
    if (!job) return

    setActionLoading(true)
    try {
      await updateDoc(doc(db, 'jobs', job.id), {
        status: 'in_progress',
        startedAt: new Date(),
        updatedAt: new Date(),
      })

      toast.success('Job started!')
      router.push('/cleaner/dashboard')
    } catch (error) {
      console.error('Error starting job:', error)
      toast.error('Failed to start job')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCompleteJob = async () => {
    if (!job) return

    setActionLoading(true)
    try {
      await updateDoc(doc(db, 'jobs', job.id), {
        status: 'completed',
        completedAt: new Date(),
        updatedAt: new Date(),
      })

      // Trigger payment transfer if job is paid
      if (job.isPaid) {
        await fetch('/api/stripe/transfer-to-cleaner', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jobId: job.id,
            paymentIntentId: job.paymentIntentId,
          }),
        })
      }

      toast.success('Job completed! Payment will be transferred to your account.')
      router.push('/cleaner/dashboard')
    } catch (error) {
      console.error('Error completing job:', error)
      toast.error('Failed to complete job')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCancelJob = async () => {
    if (!job || !confirm('Are you sure you want to cancel this job?')) return

    setActionLoading(true)
    try {
      await updateDoc(doc(db, 'jobs', job.id), {
        status: 'cancelled',
        cancelledAt: new Date(),
        updatedAt: new Date(),
      })

      toast.success('Job cancelled')
      router.push('/client/dashboard')
    } catch (error) {
      console.error('Error cancelling job:', error)
      toast.error('Failed to cancel job')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!job) {
    return <div>Job not found</div>
  }

  const isClient = userData?.role === 'client'
  const isCleaner = userData?.role === 'cleaner'
  const canStart = isCleaner && job.status === 'accepted' && job.isPaid
  const canComplete = isCleaner && job.status === 'in_progress'
  const canPay = isClient && job.status === 'accepted' && !job.isPaid
  const canCancel = isClient && job.status === 'pending'
  const canRate = isClient && job.status === 'completed' && !job.rated

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link
              href={isClient ? '/client/dashboard' : '/cleaner/dashboard'}
              className="text-2xl font-bold text-primary"
            >
              Clirnar
            </Link>
            <Link
              href={isClient ? '/client/dashboard' : '/cleaner/dashboard'}
              className="text-gray-600 hover:text-gray-900"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-md p-8">
          {/* Header */}
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {formatJobType(job.jobType)}
              </h1>
              <span
                className={`inline-block px-4 py-1 rounded-full text-sm font-medium ${
                  job.status === 'pending'
                    ? 'bg-yellow-100 text-yellow-800'
                    : job.status === 'accepted'
                    ? 'bg-blue-100 text-blue-800'
                    : job.status === 'in_progress'
                    ? 'bg-purple-100 text-purple-800'
                    : job.status === 'completed'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                {job.status.toUpperCase().replace('_', ' ')}
              </span>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-primary">£{job.suggestedPrice.toFixed(2)}</div>
              {job.isPaid && (
                <span className="text-sm text-green-600 font-medium">✓ Paid</span>
              )}
            </div>
          </div>

          {/* Payment Warning for Cleaner */}
          {isCleaner && job.status === 'accepted' && !job.isPaid && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-yellow-800">
                ⏳ <strong>Waiting for client payment.</strong> You can start the job once the client has paid.
              </p>
            </div>
          )}

          {/* Job Details */}
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div>
              <h3 className="font-semibold text-lg mb-4">Job Information</h3>
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-gray-600">📍 Location:</span>
                  <p className="font-medium">{job.address}</p>
                </div>
                <div>
                  <span className="text-gray-600">📅 Date & Time:</span>
                  <p className="font-medium">
                    {job.requestedDate.toLocaleDateString('en-GB')} at{' '}
                    {job.requestedDate.toLocaleTimeString('en-GB', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <div>
                  <span className="text-gray-600">⏱️ Duration:</span>
                  <p className="font-medium">{job.estimatedDurationMinutes} minutes</p>
                </div>
                <div>
                  <span className="text-gray-600">⚡ Priority:</span>
                  <p className="font-medium capitalize">{job.priority}</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-lg mb-4">Contact Information</h3>
              <div className="space-y-3 text-sm">
                {isClient && job.cleanerName && (
                  <div>
                    <span className="text-gray-600">👤 Cleaner:</span>
                    <p className="font-medium">{job.cleanerName}</p>
                  </div>
                )}
                {isCleaner && (
                  <>
                    <div>
                      <span className="text-gray-600">👤 Client:</span>
                      <p className="font-medium">{job.clientName}</p>
                    </div>
                    <div>
                      <span className="text-gray-600">📧 Email:</span>
                      <p className="font-medium">{job.clientEmail}</p>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Description */}
          {job.description && (
            <div className="mb-8">
              <h3 className="font-semibold text-lg mb-2">Description</h3>
              <p className="text-gray-700 bg-gray-50 p-4 rounded-lg">{job.description}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-4 flex-wrap">
            {canPay && (
              <Link
                href={`/client/jobs/${job.id}/pay`}
                className="flex-1 bg-primary text-white py-3 px-6 rounded-lg font-semibold hover:bg-primary-600 transition text-center"
              >
                💳 Pay Now
              </Link>
            )}

            {canStart && (
              <button
                onClick={handleStartJob}
                disabled={actionLoading}
                className="flex-1 bg-secondary text-white py-3 px-6 rounded-lg font-semibold hover:bg-secondary-600 transition disabled:opacity-50"
              >
                {actionLoading ? 'Starting...' : '▶️ Start Job'}
              </button>
            )}

            {canComplete && (
              <button
                onClick={handleCompleteJob}
                disabled={actionLoading}
                className="flex-1 bg-green-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-green-700 transition disabled:opacity-50"
              >
                {actionLoading ? 'Completing...' : '✓ Mark as Complete'}
              </button>
            )}

            {canRate && (
              <Link
                href={`/dashboard/jobs/${job.id}/rate`}
                className="flex-1 bg-yellow-500 text-white py-3 px-6 rounded-lg font-semibold hover:bg-yellow-600 transition text-center"
              >
                ⭐ Rate Cleaner
              </Link>
            )}

            {canCancel && (
              <button
                onClick={handleCancelJob}
                disabled={actionLoading}
                className="flex-1 bg-red-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-red-700 transition disabled:opacity-50"
              >
                {actionLoading ? 'Cancelling...' : '✕ Cancel Job'}
              </button>
            )}

            {/* Message Button */}
            {job.cleanerId && job.status !== 'cancelled' && (
              <Link
                href={`/dashboard/messages?jobId=${job.id}`}
                className="flex-1 bg-gray-100 text-gray-700 py-3 px-6 rounded-lg font-semibold hover:bg-gray-200 transition text-center"
              >
                💬 Message
              </Link>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
