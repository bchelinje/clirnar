'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { collection, query, getDocs, doc, updateDoc, orderBy } from 'firebase/firestore'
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
  adminNotes?: string
}

export default function AdminDisputesPage() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [disputes, setDisputes] = useState<Dispute[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDispute, setSelectedDispute] = useState<Dispute | null>(null)
  const [resolution, setResolution] = useState('')
  const [adminNotes, setAdminNotes] = useState('')
  const [newStatus, setNewStatus] = useState<Dispute['status']>('under_review')
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'admin') {
      router.push('/')
      return
    }

    fetchDisputes()
  }, [userData, authLoading, router])

  const fetchDisputes = async () => {
    try {
      const disputesQuery = query(
        collection(db, 'disputes'),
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

  const handleResolveDispute = async () => {
    if (!selectedDispute) return

    if (newStatus === 'resolved' && !resolution.trim()) {
      toast.error('Please provide a resolution')
      return
    }

    setUpdating(true)

    try {
      await updateDoc(doc(db, 'disputes', selectedDispute.id), {
        status: newStatus,
        resolution: newStatus === 'resolved' ? resolution : '',
        adminNotes,
        updatedAt: new Date(),
      })

      toast.success('Dispute updated successfully')
      setSelectedDispute(null)
      setResolution('')
      setAdminNotes('')
      fetchDisputes()
    } catch (error) {
      console.error('Error updating dispute:', error)
      toast.error('Failed to update dispute')
    } finally {
      setUpdating(false)
    }
  }

  const openDisputeModal = (dispute: Dispute) => {
    setSelectedDispute(dispute)
    setNewStatus(dispute.status)
    setResolution(dispute.resolution || '')
    setAdminNotes(dispute.adminNotes || '')
  }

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
            <Link href="/admin/dashboard" className="text-2xl font-bold text-primary">
              Clirnar Admin
            </Link>
            <Link href="/admin/dashboard" className="text-gray-600 hover:text-gray-900">
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Dispute Management</h1>
          <p className="text-gray-600">Review and resolve user disputes</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow text-center">
            <div className="text-3xl font-bold text-yellow-600">
              {disputes.filter((d) => d.status === 'pending').length}
            </div>
            <div className="text-sm text-gray-600 mt-1">Pending</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow text-center">
            <div className="text-3xl font-bold text-blue-600">
              {disputes.filter((d) => d.status === 'under_review').length}
            </div>
            <div className="text-sm text-gray-600 mt-1">Under Review</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow text-center">
            <div className="text-3xl font-bold text-green-600">
              {disputes.filter((d) => d.status === 'resolved').length}
            </div>
            <div className="text-sm text-gray-600 mt-1">Resolved</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow text-center">
            <div className="text-3xl font-bold text-red-600">
              {disputes.filter((d) => d.status === 'rejected').length}
            </div>
            <div className="text-sm text-gray-600 mt-1">Rejected</div>
          </div>
        </div>

        {/* Disputes List */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold">All Disputes</h2>
          </div>
          {disputes.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <p className="text-lg">No disputes to review</p>
            </div>
          ) : (
            <div className="divide-y">
              {disputes.map((dispute) => (
                <div key={dispute.id} className="p-6 hover:bg-gray-50 transition">
                  <div className="flex justify-between items-start">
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
                      <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-3">
                        <div>
                          <strong>Reporter:</strong> {dispute.reporterName} ({dispute.reportedByRole})
                        </div>
                        <div>
                          <strong>Job ID:</strong> {dispute.jobId}
                        </div>
                        <div>
                          <strong>Reason:</strong> {getReasonLabel(dispute.disputeReason)}
                        </div>
                        <div>
                          <strong>Date:</strong>{' '}
                          {dispute.createdAt.toLocaleDateString('en-GB')}
                        </div>
                      </div>
                      <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded">
                        <strong>Description:</strong> {dispute.description}
                      </p>
                      {dispute.resolution && (
                        <p className="text-sm text-green-700 bg-green-50 p-3 rounded mt-2">
                          <strong>Resolution:</strong> {dispute.resolution}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => openDisputeModal(dispute)}
                      className="ml-4 bg-primary text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary-600 transition"
                    >
                      Manage
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Dispute Management Modal */}
      {selectedDispute && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <h2 className="text-2xl font-bold text-gray-900">Manage Dispute</h2>
            </div>
            <div className="p-6">
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-2">Dispute Details</h3>
                <div className="bg-gray-50 p-4 rounded-lg space-y-2 text-sm">
                  <p><strong>Job Type:</strong> {selectedDispute.jobType}</p>
                  <p><strong>Reporter:</strong> {selectedDispute.reporterName} ({selectedDispute.reportedByRole})</p>
                  <p><strong>Reason:</strong> {getReasonLabel(selectedDispute.disputeReason)}</p>
                  <p><strong>Description:</strong> {selectedDispute.description}</p>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as Dispute['status'])}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="pending">Pending</option>
                  <option value="under_review">Under Review</option>
                  <option value="resolved">Resolved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              {newStatus === 'resolved' && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Resolution *
                  </label>
                  <textarea
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    rows={4}
                    placeholder="Explain the resolution..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              )}

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admin Notes (Internal Only)
                </label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={3}
                  placeholder="Add internal notes..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleResolveDispute}
                  disabled={updating}
                  className="flex-1 bg-primary text-white py-2 rounded-lg font-semibold hover:bg-primary-600 transition disabled:opacity-50"
                >
                  {updating ? 'Updating...' : 'Update Dispute'}
                </button>
                <button
                  onClick={() => setSelectedDispute(null)}
                  className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg font-semibold hover:bg-gray-300 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
