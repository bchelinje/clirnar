'use client'

import { useState } from 'react'
import { Job } from '@/lib/types'
import {
  calculateCancellationRefund,
  formatTimeUntilJob,
  getCancellationPolicySummary,
} from '@/lib/utils/cancellation'
import { doc, updateDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase/config'
import toast from 'react-hot-toast'

interface CancellationModalProps {
  job: Job
  isOpen: boolean
  onClose: () => void
  userRole: 'client' | 'cleaner'
}

export default function CancellationModal({
  job,
  isOpen,
  onClose,
  userRole,
}: CancellationModalProps) {
  const [cancellationReason, setCancellationReason] = useState('')
  const [additionalNotes, setAdditionalNotes] = useState('')
  const [loading, setLoading] = useState(false)

  if (!isOpen) return null

  const cancellationResult = calculateCancellationRefund(
    job.status,
    job.requestedDate,
    job.suggestedPrice
  )

  const handleCancel = async () => {
    if (!cancellationReason) {
      toast.error('Please select a cancellation reason')
      return
    }

    if (!cancellationResult.canCancel) {
      toast.error('This job cannot be cancelled')
      return
    }

    setLoading(true)

    try {
      await updateDoc(doc(db, 'jobs', job.id), {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelledBy: userRole,
        cancellationReason,
        cancellationNotes: additionalNotes,
        refundPercentage: cancellationResult.refundPercentage,
        refundAmount: cancellationResult.refundAmount,
        cancellationFee: cancellationResult.fee,
        updatedAt: new Date(),
      })

      toast.success('Job cancelled successfully')
      onClose()
    } catch (error) {
      console.error('Error cancelling job:', error)
      toast.error('Failed to cancel job')
    } finally {
      setLoading(false)
    }
  }

  const reasons = [
    'Schedule conflict',
    'Found another cleaner',
    'No longer needed',
    'Price too high',
    'Personal emergency',
    'Weather conditions',
    'Other',
  ]

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Cancel Booking</h2>
              <p className="text-sm text-gray-600 mt-1">
                Job ID: {job.id.substring(0, 8)}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition"
            >
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Refund Information */}
          <div
            className={`p-6 rounded-lg mb-6 ${
              cancellationResult.refundPercentage >= 90
                ? 'bg-green-50 border border-green-200'
                : cancellationResult.refundPercentage >= 50
                ? 'bg-yellow-50 border border-yellow-200'
                : 'bg-red-50 border border-red-200'
            }`}
          >
            <h3 className="font-semibold text-lg mb-3">Refund Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-700">Original price:</span>
                <span className="font-medium">£{job.suggestedPrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-700">Time until job:</span>
                <span className="font-medium">
                  {formatTimeUntilJob(cancellationResult.timeUntilJob)}
                </span>
              </div>
              <div className="border-t pt-2 mt-2">
                <div className="flex justify-between text-base mb-1">
                  <span className="font-semibold">Refund ({cancellationResult.refundPercentage}%):</span>
                  <span className="font-bold text-green-600">
                    £{cancellationResult.refundAmount.toFixed(2)}
                  </span>
                </div>
                {cancellationResult.fee > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Cancellation fee:</span>
                    <span className="text-red-600">-£{cancellationResult.fee.toFixed(2)}</span>
                  </div>
                )}
              </div>
            </div>
            <p className="text-sm mt-3 text-gray-700">
              <strong>Policy:</strong> {cancellationResult.reason}
            </p>
          </div>

          {/* Cancellation Reason */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Reason for cancellation <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {reasons.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setCancellationReason(reason)}
                  className={`p-3 rounded-lg border-2 text-sm font-medium transition-all ${
                    cancellationReason === reason
                      ? 'border-teal-600 bg-teal-50 text-teal-900'
                      : 'border-gray-200 hover:border-teal-300'
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>

          {/* Additional Notes */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Additional notes (optional)
            </label>
            <textarea
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              rows={3}
              placeholder="Any additional information..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Cancellation Policy */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <h4 className="font-semibold text-blue-900 text-sm mb-2">Cancellation Policy</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              {getCancellationPolicySummary().map((policy, index) => (
                <li key={index}>• {policy}</li>
              ))}
            </ul>
          </div>

          {/* Warning */}
          {!cancellationResult.canCancel && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-red-800">
                <strong>Cannot cancel:</strong> {cancellationResult.reason}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={handleCancel}
              disabled={loading || !cancellationResult.canCancel || !cancellationReason}
              className="flex-1 bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Cancelling...' : 'Confirm Cancellation'}
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
            >
              Keep Booking
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
