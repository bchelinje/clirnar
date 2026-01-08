'use client'

import { Job } from '@/lib/types'
import { useState } from 'react'
import { doc, updateDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase/config'
import toast from 'react-hot-toast'
import PhotoUpload from './PhotoUpload'
import { formatJobType } from '@/lib/utils/formatters'

interface JobDetailsModalProps {
  job: Job | null
  isOpen: boolean
  onClose: () => void
  onAccept?: (jobId: string, job: Job) => void
  showAcceptButton?: boolean
  showJobActions?: boolean
  hasAccess?: boolean // Has cleaner paid to access this job?
}

export default function JobDetailsModal({
  job,
  isOpen,
  onClose,
  onAccept,
  showAcceptButton = false,
  showJobActions = false,
  hasAccess = true, // Default to true for existing functionality (clients, accepted jobs, etc.)
}: JobDetailsModalProps) {
  const [loading, setLoading] = useState(false)
  const [showCompletionForm, setShowCompletionForm] = useState(false)
  const [completionPhotos, setCompletionPhotos] = useState<string[]>([])
  const [completionNotes, setCompletionNotes] = useState('')

  if (!isOpen || !job) return null

  // Check if the job can be started (date validation + approval check)
  const canStartJob = () => {
    if (job.status !== 'approved') return false
    const now = new Date()
    return now >= job.requestedDate
  }

  // Check if waiting for client approval
  const isWaitingForApproval = () => {
    return job.status === 'pending_approval'
  }

  const timeUntilStart = () => {
    const now = new Date()
    const diff = job.requestedDate.getTime() - now.getTime()
    if (diff <= 0) return null

    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

    if (hours > 24) {
      const days = Math.floor(hours / 24)
      return `${days} day${days > 1 ? 's' : ''}`
    }
    if (hours > 0) {
      return `${hours} hour${hours > 1 ? 's' : ''} ${minutes} min`
    }
    return `${minutes} minute${minutes > 1 ? 's' : ''}`
  }

  const handleStartJob = async () => {
    if (!job || !canStartJob()) return

    setLoading(true)
    try {
      await updateDoc(doc(db, 'jobs', job.id), {
        status: 'in_progress',
        startedAt: new Date(),
        updatedAt: new Date(),
      })
      toast.success('Job started successfully!')
      onClose()
    } catch (error) {
      console.error('Error starting job:', error)
      toast.error('Failed to start job')
    } finally {
      setLoading(false)
    }
  }

  const handleCompleteJob = async () => {
    if (!job || job.status !== 'in_progress') return

    setLoading(true)
    try {
      await updateDoc(doc(db, 'jobs', job.id), {
        status: 'completed',
        completedAt: new Date(),
        updatedAt: new Date(),
        completionPhotos: completionPhotos,
        completionNotes: completionNotes,
      })
      toast.success('Job completed successfully!')
      setShowCompletionForm(false)
      setCompletionPhotos([])
      setCompletionNotes('')
      onClose()
    } catch (error) {
      console.error('Error completing job:', error)
      toast.error('Failed to complete job')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden transform transition-all">
          {/* Header */}
          <div className="bg-gradient-to-r from-teal-600 to-cyan-600 p-6 text-white">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-3xl font-bold font-display mb-2">
                  {formatJobType(job.jobType)}
                </h2>
                <div className="flex items-center gap-2 text-teal-100">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                  </svg>
                  {hasAccess ? (
                    <span className="font-medium">{job.address}</span>
                  ) : (
                    <span className="font-medium flex items-center gap-2">
                      {job.postcode} (Area only)
                      <svg className="w-4 h-4 text-amber-300" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                      </svg>
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-6 space-y-6">
            {/* Status Badge */}
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500 font-medium">Status:</span>
              <span
                className={`inline-flex px-3 py-1 rounded-full text-sm font-semibold ${
                  job.status === 'pending' ? 'bg-gray-100 text-gray-800' :
                  job.status === 'accepted' ? 'bg-amber-100 text-amber-800' :
                  job.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                  job.status === 'completed' ? 'bg-green-100 text-green-800' :
                  'bg-gray-100 text-gray-800'
                }`}
              >
                {job.status.replace('_', ' ').toUpperCase()}
              </span>
              {job.isPaid && job.status === 'accepted' && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  PAID
                </span>
              )}
            </div>

            {/* Waiting for Client Approval - For Cleaners */}
            {showJobActions && isWaitingForApproval() && (
              <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <svg className="w-6 h-6 text-purple-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                  </svg>
                  <div className="flex-1">
                    <div className="font-bold text-purple-900 mb-1">⏳ Waiting for Client Approval</div>
                    <div className="text-sm text-purple-800 mb-3">
                      The client is reviewing your application. You'll be notified once they approve you to start this job.
                    </div>

                    {/* Client Contact Details */}
                    <div className="bg-white border border-purple-200 rounded-lg p-3 mt-3">
                      <div className="text-xs font-semibold text-purple-900 mb-2">Client Contact Information</div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                          <svg className="w-4 h-4 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                          </svg>
                          <span className="font-medium">{job.clientName}</span>
                        </div>
                        {job.clientEmail && (
                          <div className="flex items-center gap-2 text-sm text-gray-700">
                            <svg className="w-4 h-4 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                              <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                            </svg>
                            <a href={`mailto:${job.clientEmail}`} className="hover:underline">{job.clientEmail}</a>
                          </div>
                        )}
                        {job.clientPhone && (
                          <div className="flex items-center gap-2 text-sm text-gray-700">
                            <svg className="w-4 h-4 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                            </svg>
                            <a href={`tel:${job.clientPhone}`} className="hover:underline">{job.clientPhone}</a>
                          </div>
                        )}
                      </div>
                      <div className="text-xs text-purple-700 mt-2 italic">
                        Feel free to contact the client to discuss job details while waiting for approval.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Description */}
            {job.description && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">Description</h3>
                <p className="text-gray-700 bg-gray-50 p-4 rounded-lg">{job.description}</p>
              </div>
            )}

            {/* Job Details Grid */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-teal-50 p-4 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-teal-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 font-medium">Date & Time</div>
                    <div className="text-sm text-gray-900 font-semibold">
                      {job.requestedDate.toLocaleDateString('en-GB')}
                    </div>
                    <div className="text-sm text-gray-600">
                      {job.requestedDate.toLocaleTimeString('en-GB', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-cyan-50 p-4 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-cyan-100 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-cyan-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 font-medium">Duration</div>
                    <div className="text-sm text-gray-900 font-semibold">
                      {job.estimatedDurationMinutes} minutes
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-teal-50 p-4 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-teal-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <div className="text-xs text-gray-500 font-medium">Client</div>
                    {hasAccess ? (
                      <div className="text-sm text-gray-900 font-semibold">{job.clientName}</div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="text-sm text-gray-900 font-semibold">
                          {job.clientName.split(' ')[0]} {job.clientName.split(' ')[1]?.charAt(0) || ''}***
                        </div>
                        <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-cyan-50 p-4 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-cyan-100 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-cyan-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 font-medium">Payment</div>
                    {job.showPriceToCleaners === false && !hasAccess ? (
                      <div className="flex items-center gap-2">
                        <div className="text-xl font-bold text-gray-400">
                          £••••
                        </div>
                        <div className="flex items-center gap-1 text-xs text-amber-600 font-semibold">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                          </svg>
                          Hidden - Pay to view
                        </div>
                      </div>
                    ) : (
                      <div className="text-2xl text-teal-600 font-bold">
                        £{job.suggestedPrice.toFixed(2)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Requirements */}
            {job.requirements && job.requirements.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">Requirements</h3>
                <div className="flex flex-wrap gap-2">
                  {job.requirements.map((req, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-teal-100 text-teal-700 rounded-full text-sm font-medium"
                    >
                      {req}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Cleaner Info (if accepted/in progress) */}
            {job.cleanerName && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-sm text-gray-500 font-medium mb-1">Assigned Cleaner</div>
                <div className="text-lg text-gray-900 font-semibold">{job.cleanerName}</div>
              </div>
            )}

            {/* Completion Photos Display (for completed jobs) */}
            {job.status === 'completed' && job.completionPhotos && job.completionPhotos.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Completion Photos</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {job.completionPhotos.map((photo, index) => (
                    <img
                      key={index}
                      src={photo}
                      alt={`Completion photo ${index + 1}`}
                      className="w-full h-40 object-cover rounded-lg border-2 border-teal-100 shadow-md cursor-pointer hover:scale-105 transition-transform"
                      onClick={() => window.open(photo, '_blank')}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Completion Notes Display (for completed jobs) */}
            {job.status === 'completed' && job.completionNotes && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">Completion Notes</h3>
                <p className="text-gray-700 bg-gray-50 p-4 rounded-lg">{job.completionNotes}</p>
              </div>
            )}
          </div>

          {/* Job Completion Form */}
          {showJobActions && showCompletionForm && job.status === 'in_progress' && (
            <div className="p-6 bg-gradient-to-br from-teal-50 to-cyan-50 border-t-2 border-teal-200">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Complete Job</h3>

              <div className="space-y-4">
                {/* Photo Upload */}
                <PhotoUpload
                  onPhotosUploaded={setCompletionPhotos}
                  maxPhotos={5}
                  uploadPath={`jobs/${job.id}/completion`}
                />

                {/* Completion Notes */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Completion Notes (Optional)
                  </label>
                  <textarea
                    value={completionNotes}
                    onChange={(e) => setCompletionNotes(e.target.value)}
                    rows={4}
                    placeholder="Add any notes about the job completion..."
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white"
                  />
                </div>

                <div className="flex gap-3 justify-end">
                  <button
                    onClick={() => {
                      setShowCompletionForm(false)
                      setCompletionPhotos([])
                      setCompletionNotes('')
                    }}
                    className="px-6 py-3 text-gray-700 font-semibold hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCompleteJob}
                    disabled={loading}
                    className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold rounded-lg hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Completing...' : 'Submit & Complete'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="p-6 bg-gray-50 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <button
                onClick={onClose}
                className="px-6 py-3 text-gray-700 font-semibold hover:bg-gray-200 rounded-lg transition-colors"
              >
                Close
              </button>

              <div className="flex gap-3">
                {/* Accept Job Button */}
                {showAcceptButton && onAccept && job.status === 'pending' && (
                  <button
                    onClick={() => {
                      onAccept(job.id, job)
                      onClose()
                    }}
                    className="px-6 py-3 bg-gradient-to-r from-teal-600 to-cyan-600 text-white font-semibold rounded-lg hover:shadow-lg transition-all"
                  >
                    Accept Job
                  </button>
                )}

                {/* Start Job Button (with date and payment validation) */}
                {showJobActions && job.status === 'accepted' && !isWaitingForPayment() && (
                  <>
                    {!canStartJob() && timeUntilStart() && job.isPaid && (
                      <div className="flex items-center gap-2 px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg">
                        <svg className="w-5 h-5 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                        </svg>
                        <span className="text-sm font-semibold text-amber-800">
                          Can start in {timeUntilStart()}
                        </span>
                      </div>
                    )}
                    <button
                      onClick={handleStartJob}
                      disabled={!canStartJob() || loading}
                      className="px-6 py-3 bg-gradient-to-r from-teal-600 to-cyan-600 text-white font-semibold rounded-lg hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? 'Starting...' : 'Start Job'}
                    </button>
                  </>
                )}

                {/* Complete Job Button */}
                {showJobActions && job.status === 'in_progress' && !showCompletionForm && (
                  <button
                    onClick={() => setShowCompletionForm(true)}
                    className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold rounded-lg hover:shadow-lg transition-all"
                  >
                    Complete Job
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
