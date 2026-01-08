'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { collection, addDoc, query, where, getDocs } from 'firebase/firestore'
import Link from 'next/link'
import toast from 'react-hot-toast'

interface Job {
  id: string
  jobType: string
  status: string
  cleanerName?: string
  clientName?: string
  suggestedPrice: number
}

export default function SubmitDisputePage() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [jobs, setJobs] = useState<Job[]>([])
  const [selectedJobId, setSelectedJobId] = useState('')
  const [disputeReason, setDisputeReason] = useState('')
  const [description, setDescription] = useState('')
  const [evidence, setEvidence] = useState<File[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    const fetchJobs = async () => {
      if (!userData) return

      try {
        // Fetch completed or cancelled jobs for this user
        const jobsQuery = query(
          collection(db, 'jobs'),
          where(
            userData.role === 'client' ? 'clientId' : 'cleanerId',
            '==',
            userData.id
          )
        )

        const snapshot = await getDocs(jobsQuery)
        const jobsList = snapshot.docs
          .map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
          .filter((job) =>
            job.status === 'completed' ||
            job.status === 'cancelled' ||
            job.status === 'in_progress'
          ) as Job[]

        setJobs(jobsList)
      } catch (error) {
        console.error('Error fetching jobs:', error)
        toast.error('Failed to load jobs')
      }
    }

    fetchJobs()
  }, [userData, authLoading, router])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setEvidence(Array.from(e.target.files))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedJobId || !disputeReason || !description) {
      toast.error('Please fill in all required fields')
      return
    }

    setLoading(true)

    try {
      const selectedJob = jobs.find(j => j.id === selectedJobId)

      // Create dispute in Firestore
      await addDoc(collection(db, 'disputes'), {
        jobId: selectedJobId,
        jobType: selectedJob?.jobType,
        reportedBy: userData?.id,
        reportedByRole: userData?.role,
        reporterName: userData?.fullName,
        disputeReason,
        description,
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
        resolution: null,
        adminNotes: '',
        evidenceUrls: [], // File uploads would go here in production
      })

      toast.success('Dispute submitted successfully')
      router.push('/dashboard/disputes')
    } catch (error: any) {
      console.error('Error submitting dispute:', error)
      toast.error('Failed to submit dispute')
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
            <Link href={`/${userData?.role}/dashboard`} className="text-2xl font-bold text-primary">
              Clirnar
            </Link>
            <Link href="/dashboard/disputes" className="text-gray-600 hover:text-gray-900">
              ← Back to Disputes
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">⚖️</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Submit a Dispute</h1>
          <p className="text-gray-600">
            We'll review your dispute and work towards a fair resolution
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-8">
          {/* Select Job */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Job <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">-- Select a job --</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.jobType} - {job.status} - £{job.suggestedPrice}
                  {userData?.role === 'client' ? ` (${job.cleanerName || 'No cleaner'})` : ` (${job.clientName})`}
                </option>
              ))}
            </select>
            {jobs.length === 0 && (
              <p className="text-sm text-gray-500 mt-2">
                No eligible jobs found. You can only dispute completed, in-progress, or cancelled jobs.
              </p>
            )}
          </div>

          {/* Dispute Reason */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Dispute Reason <span className="text-red-500">*</span>
            </label>
            <select
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">-- Select a reason --</option>
              <option value="poor_quality">Poor Quality of Service</option>
              <option value="not_completed">Job Not Completed</option>
              <option value="damage">Damage to Property</option>
              <option value="no_show">Cleaner/Client No-Show</option>
              <option value="payment_issue">Payment Issue</option>
              <option value="safety_concern">Safety Concern</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Description */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Detailed Description <span className="text-red-500">*</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={6}
              placeholder="Please provide a detailed description of the issue..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <p className="text-sm text-gray-500 mt-2">
              Include dates, times, and any relevant details that will help us understand the situation.
            </p>
          </div>

          {/* Evidence Upload */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Evidence (Optional)
            </label>
            <input
              type="file"
              multiple
              accept="image/*,.pdf"
              onChange={handleFileChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <p className="text-sm text-gray-500 mt-2">
              Upload photos, screenshots, or documents that support your dispute (max 5 files)
            </p>
            {evidence.length > 0 && (
              <div className="mt-2">
                <p className="text-sm text-gray-700">Selected files:</p>
                <ul className="list-disc list-inside text-sm text-gray-600">
                  {evidence.map((file, index) => (
                    <li key={index}>{file.name}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <h4 className="font-semibold text-blue-900 mb-2">What Happens Next?</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Our team will review your dispute within 24-48 hours</li>
              <li>• We may contact both parties for additional information</li>
              <li>• We'll work towards a fair resolution based on the evidence</li>
              <li>• You'll receive updates via email and in-app notifications</li>
            </ul>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || jobs.length === 0}
            className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Submitting...' : 'Submit Dispute'}
          </button>
        </form>
      </main>
    </div>
  )
}
