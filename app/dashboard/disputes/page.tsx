'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore'
import Link from 'next/link'
import toast from 'react-hot-toast'

interface Dispute {
  id: string
  jobId: string
  jobType: string
  reportedBy: string
  reportedByRole: string
  reporterName: string
  disputeReason: string
  description: string
  status: 'pending' | 'under_review' | 'resolved' | 'rejected'
  createdAt: Date
  resolution?: string
}

export default function DisputesPage() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [disputes, setDisputes] = useState<Dispute[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    const fetchDisputes = async () => {
      if (!userData) return

      try {
        const disputesQuery = query(
          collection(db, 'disputes'),
          where('reportedBy', '==', userData.id),
          orderBy('createdAt', 'desc')
        )

        const snapshot = await getDocs(disputesQuery)
        const disputesList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
        })) as Dispute[]

        setDisputes(disputesList)
      } catch (error) {
        console.error('Error fetching disputes:', error)
        toast.error('Failed to load disputes')
      } finally {
        setLoading(false)
      }
    }

    fetchDisputes()
  }, [userData, authLoading, router])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'under_review':
        return 'bg-blue-100 text-blue-800'
      case 'resolved':
        return 'bg-green-100 text-green-800'
      case 'rejected':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getReasonLabel = (reason: string) => {
    const labels: { [key: string]: string } = {
      poor_quality: 'Poor Quality of Service',
      not_completed: 'Job Not Completed',
      damage: 'Damage to Property',
      no_show: 'No-Show',
      payment_issue: 'Payment Issue',
      safety_concern: 'Safety Concern',
      other: 'Other',
    }
    return labels[reason] || reason
  }

  if (authLoading || loading) {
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
            <Link href={`/${userData?.role}/dashboard`} className="text-2xl font-bold text-primary">
              Clirnar
            </Link>
            <Link href={`/${userData?.role}/dashboard`} className="text-gray-600 hover:text-gray-900">
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">⚖️</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Dispute Resolution</h1>
          <p className="text-gray-600">
            View and manage your disputes
          </p>
        </div>

        {/* Submit New Dispute Button */}
        <div className="mb-6 text-center">
          <Link
            href="/dashboard/disputes/submit"
            className="inline-block bg-primary text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-600 transition"
          >
            Submit New Dispute
          </Link>
        </div>

        {/* Disputes List */}
        <div className="bg-white rounded-lg shadow">
          {disputes.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <p className="text-4xl mb-4">📋</p>
              <p className="text-lg font-medium mb-2">No disputes filed</p>
              <p className="text-sm">
                If you have an issue with a job, you can submit a dispute for review.
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {disputes.map((dispute) => (
                <div key={dispute.id} className="p-6 hover:bg-gray-50 transition">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {dispute.jobType}
                        </h3>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            dispute.status
                          )}`}
                        >
                          {dispute.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">
                        <strong>Reason:</strong> {getReasonLabel(dispute.disputeReason)}
                      </p>
                      <p className="text-sm text-gray-600 mb-2">
                        <strong>Job ID:</strong> {dispute.jobId}
                      </p>
                      <p className="text-sm text-gray-500">
                        Submitted: {dispute.createdAt.toLocaleDateString('en-GB', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-700 font-medium mb-1">Description:</p>
                    <p className="text-sm text-gray-600">{dispute.description}</p>
                  </div>

                  {dispute.resolution && (
                    <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-sm text-green-900 font-medium mb-1">
                        ✓ Resolution:
                      </p>
                      <p className="text-sm text-green-800">{dispute.resolution}</p>
                    </div>
                  )}

                  {dispute.status === 'pending' && (
                    <div className="mt-4 text-sm text-blue-600">
                      <p>⏳ Your dispute is being reviewed. We'll notify you of any updates.</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-3">Dispute Resolution Process</h3>
          <div className="space-y-3 text-sm text-blue-800">
            <div className="flex gap-3">
              <span className="font-bold">1.</span>
              <p>Submit your dispute with detailed information and evidence</p>
            </div>
            <div className="flex gap-3">
              <span className="font-bold">2.</span>
              <p>Our team reviews the dispute within 24-48 hours</p>
            </div>
            <div className="flex gap-3">
              <span className="font-bold">3.</span>
              <p>We may contact both parties for additional information</p>
            </div>
            <div className="flex gap-3">
              <span className="font-bold">4.</span>
              <p>We make a fair decision based on platform policies and evidence</p>
            </div>
            <div className="flex gap-3">
              <span className="font-bold">5.</span>
              <p>Both parties are notified of the resolution</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
