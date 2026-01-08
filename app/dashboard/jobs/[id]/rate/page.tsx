'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { doc, getDoc, updateDoc, addDoc, collection, query, where, getDocs } from 'firebase/firestore'
import { Job } from '@/lib/types'
import Link from 'next/link'
import toast from 'react-hot-toast'

export default function RateJobPage() {
  const router = useRouter()
  const params = useParams()
  const { userData, loading: authLoading } = useAuth()
  const [job, setJob] = useState<Job | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [review, setReview] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])

  const ratingTags = {
    5: ['Excellent service', 'Highly recommend', 'Very professional', 'Outstanding'],
    4: ['Great work', 'Professional', 'Good value', 'Reliable'],
    3: ['Acceptable', 'Average', 'Room for improvement', 'Decent'],
    2: ['Below average', 'Poor communication', 'Not satisfied', 'Needs improvement'],
    1: ['Very poor', 'Unprofessional', 'Would not recommend', 'Disappointed'],
  }

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'client') {
      router.push('/')
      return
    }

    const fetchJob = async () => {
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

        if (jobData.status !== 'completed') {
          toast.error('Job must be completed before rating')
          router.push(`/dashboard/jobs/${params.id}`)
          return
        }

        if (jobData.rated) {
          toast.error('You have already rated this job')
          router.push('/client/dashboard')
          return
        }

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

  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault()

    if (rating === 0) {
      toast.error('Please select a rating')
      return
    }

    setSubmitting(true)

    try {
      if (!job) return

      // Add review to reviews collection
      await addDoc(collection(db, 'reviews'), {
        jobId: job.id,
        cleanerId: job.cleanerId,
        clientId: userData!.id,
        clientName: userData!.fullName,
        rating,
        review: review || null,
        tags: selectedTags,
        createdAt: new Date(),
      })

      // Update job as rated
      await updateDoc(doc(db, 'jobs', job.id), {
        rated: true,
        rating,
        ratedAt: new Date(),
      })

      // Update cleaner's average rating
      const reviewsQuery = query(
        collection(db, 'reviews'),
        where('cleanerId', '==', job.cleanerId)
      )
      const reviewsSnapshot = await getDocs(reviewsQuery)
      const allRatings = reviewsSnapshot.docs.map((doc) => doc.data().rating)
      allRatings.push(rating) // Include this new rating
      const avgRating = allRatings.reduce((a, b) => a + b, 0) / allRatings.length

      await updateDoc(doc(db, 'users', job.cleanerId!), {
        rating: avgRating,
        reviewCount: allRatings.length,
      })

      toast.success('Thank you for your rating!')
      router.push('/client/dashboard')
    } catch (error) {
      console.error('Error submitting rating:', error)
      toast.error('Failed to submit rating')
    } finally {
      setSubmitting(false)
    }
  }

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    )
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

  const currentRating = hoverRating || rating
  const emoji = currentRating >= 4 ? '😊' : currentRating >= 3 ? '😐' : currentRating >= 1 ? '☹️' : '⭐'

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link href="/client/dashboard" className="text-2xl font-bold text-primary">
              Clirnar
            </Link>
            <Link href="/client/dashboard" className="text-gray-600 hover:text-gray-900">
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="text-center mb-8">
            <div className="text-6xl mb-4">{emoji}</div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Rate Your Cleaner</h1>
            <p className="text-gray-600">
              How was your experience with {job.cleanerName}?
            </p>
          </div>

          <form onSubmit={handleSubmitRating} className="space-y-8">
            {/* Star Rating */}
            <div className="text-center">
              <div className="flex justify-center gap-2 mb-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="text-5xl hover:scale-110 transition-transform"
                  >
                    {star <= currentRating ? '⭐' : '☆'}
                  </button>
                ))}
              </div>
              {rating > 0 && (
                <p className="text-lg font-semibold text-primary">
                  {rating === 5
                    ? 'Excellent!'
                    : rating === 4
                    ? 'Great!'
                    : rating === 3
                    ? 'Good'
                    : rating === 2
                    ? 'Below Average'
                    : 'Poor'}
                </p>
              )}
            </div>

            {/* Quick Tags */}
            {rating > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Quick Feedback (Optional)
                </label>
                <div className="flex flex-wrap gap-2">
                  {ratingTags[rating as keyof typeof ratingTags].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                        selectedTags.includes(tag)
                          ? 'bg-primary text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Written Review */}
            <div>
              <label htmlFor="review" className="block text-sm font-medium text-gray-700 mb-2">
                Write a Review (Optional)
              </label>
              <textarea
                id="review"
                value={review}
                onChange={(e) => setReview(e.target.value)}
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Share your experience..."
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting || rating === 0}
              className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Submitting...' : 'Submit Rating'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
