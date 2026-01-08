'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { collection, query, where, getDocs } from 'firebase/firestore'
import Link from 'next/link'
import { Job } from '@/lib/types'
import { RecommendationEngine } from '@/lib/utils/recommendations'

interface JobHistory {
  completedJobs: number
  averageRating: number
  jobTypes: Record<string, number>
  successRate: number
  totalEarnings: number
}

interface RecommendedJob extends Job {
  recommendationScore?: number
  recommendationReasons?: string[]
}

export default function RecommendationsPage() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [recommendedJobs, setRecommendedJobs] = useState<RecommendedJob[]>([])
  const [jobHistory, setJobHistory] = useState<JobHistory | null>(null)
  const [insights, setInsights] = useState<{
    strengths: string[]
    opportunities: string[]
    recommendations: string[]
  } | null>(null)
  const [suggestions, setSuggestions] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'cleaner') {
      router.push('/')
      return
    }

    fetchRecommendations()
  }, [userData, authLoading, router])

  const fetchRecommendations = async () => {
    if (!userData) return

    try {
      // Fetch job history
      const historyQuery = query(
        collection(db, 'jobs'),
        where('cleanerId', '==', userData.id),
        where('status', '==', 'completed')
      )

      const historySnapshot = await getDocs(historyQuery)
      const completedJobs = historySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        requestedDate: doc.data().requestedDate?.toDate() || new Date(),
      })) as Job[]

      // Calculate job history stats
      const jobTypes: Record<string, number> = {}
      let totalRating = 0
      let ratingCount = 0
      let totalEarnings = 0

      completedJobs.forEach((job) => {
        jobTypes[job.jobType] = (jobTypes[job.jobType] || 0) + 1

        if (job.rating) {
          totalRating += job.rating
          ratingCount++
        }

        if (job.cleanerEarnings) {
          totalEarnings += job.cleanerEarnings
        }
      })

      const history: JobHistory = {
        completedJobs: completedJobs.length,
        averageRating: ratingCount > 0 ? totalRating / ratingCount : 0,
        jobTypes,
        successRate: completedJobs.length > 0 ? 1.0 : 0, // Could calculate from accepted vs completed
        totalEarnings,
      }

      setJobHistory(history)

      // Generate insights
      if (completedJobs.length > 0) {
        const performanceInsights = RecommendationEngine.generatePerformanceInsights(history)
        setInsights(performanceInsights)

        const personalizedSuggestions = RecommendationEngine.generatePersonalizedSuggestions(
          userData,
          history
        )
        setSuggestions(personalizedSuggestions)
      }

      // Fetch available jobs
      const availableJobsQuery = query(
        collection(db, 'jobs'),
        where('status', '==', 'pending')
      )

      const availableSnapshot = await getDocs(availableJobsQuery)
      const availableJobs = availableSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        requestedDate: doc.data().requestedDate?.toDate() || new Date(),
      })) as Job[]

      // Get recommendations
      const recommendations = await RecommendationEngine.recommendJobsForCleaner(
        userData,
        availableJobs,
        history
      )

      // Apply scores to jobs
      const jobsWithScores = availableJobs.map((job) => {
        const rec = recommendations.find((r) => r.jobId === job.id)
        return {
          ...job,
          recommendationScore: rec?.score || 0,
          recommendationReasons: rec?.reasons || [],
        }
      })

      // Sort by recommendation score
      const sortedJobs = jobsWithScores.sort(
        (a, b) => (b.recommendationScore || 0) - (a.recommendationScore || 0)
      )

      setRecommendedJobs(sortedJobs)
    } catch (error) {
      console.error('Error fetching recommendations:', error)
    } finally {
      setLoading(false)
    }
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
      <nav className="bg-white/80 backdrop-blur-md border-b border-teal-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <Link
              href="/cleaner/dashboard"
              className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-7 h-7 text-white">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
                </svg>
              </div>
              <span className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                Recommendations
              </span>
            </Link>
            <Link
              href="/cleaner/dashboard"
              className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
            >
              ← Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <div className="text-6xl mb-4">🎯</div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Personalized Job Recommendations</h1>
          <p className="text-xl text-gray-600">
            AI-powered matches based on your skills, location, and preferences
          </p>
        </div>

        {/* Performance Insights */}
        {insights && (
          <div className="grid md:grid-cols-3 gap-6 mb-12">
            {/* Strengths */}
            {insights.strengths.length > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-2xl">💪</span>
                  <h3 className="font-bold text-green-900">Your Strengths</h3>
                </div>
                <ul className="space-y-2 text-sm text-green-800">
                  {insights.strengths.map((strength, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-green-600 flex-shrink-0">✓</span>
                      <span>{strength}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Opportunities */}
            {insights.opportunities.length > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-2xl">📈</span>
                  <h3 className="font-bold text-blue-900">Growth Opportunities</h3>
                </div>
                <ul className="space-y-2 text-sm text-blue-800">
                  {insights.opportunities.map((opportunity, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-blue-600 flex-shrink-0">→</span>
                      <span>{opportunity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Recommendations */}
            {insights.recommendations.length > 0 && (
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-6">
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-2xl">💡</span>
                  <h3 className="font-bold text-purple-900">Smart Tips</h3>
                </div>
                <ul className="space-y-2 text-sm text-purple-800">
                  {insights.recommendations.map((recommendation, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-purple-600 flex-shrink-0">•</span>
                      <span>{recommendation}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Personalized Suggestions */}
        {suggestions && (
          <div className="bg-gradient-to-r from-teal-50 to-cyan-50 p-6 rounded-lg border border-teal-200 mb-12">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Your Optimal Job Profile</h2>
            <div className="grid md:grid-cols-4 gap-6">
              <div>
                <div className="text-sm text-gray-600 mb-2">Recommended Job Types</div>
                <div className="flex flex-wrap gap-2">
                  {suggestions.suggestedJobTypes.map((type: string) => (
                    <span
                      key={type}
                      className="px-3 py-1 bg-teal-100 text-teal-800 rounded-full text-xs font-semibold"
                    >
                      {type}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600 mb-2">Target Price Range</div>
                <div className="text-lg font-bold text-gray-900">
                  £{suggestions.suggestedPriceRange.min} - £{suggestions.suggestedPriceRange.max}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600 mb-2">Optimal Radius</div>
                <div className="text-lg font-bold text-gray-900">
                  {suggestions.suggestedRadius} miles
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600 mb-2">Best Times</div>
                <div className="flex flex-wrap gap-2">
                  {suggestions.bestTimes.map((time: string) => (
                    <span
                      key={time}
                      className="px-3 py-1 bg-cyan-100 text-cyan-800 rounded-full text-xs font-semibold capitalize"
                    >
                      {time}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Job History Stats */}
        {jobHistory && (
          <div className="grid md:grid-cols-4 gap-6 mb-12">
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-sm text-gray-600 mb-1">Completed Jobs</div>
              <div className="text-3xl font-bold text-teal-600">{jobHistory.completedJobs}</div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-sm text-gray-600 mb-1">Average Rating</div>
              <div className="text-3xl font-bold text-yellow-600">
                {jobHistory.averageRating.toFixed(1)} ⭐
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-sm text-gray-600 mb-1">Success Rate</div>
              <div className="text-3xl font-bold text-green-600">
                {(jobHistory.successRate * 100).toFixed(0)}%
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-sm text-gray-600 mb-1">Total Earnings</div>
              <div className="text-3xl font-bold text-blue-600">
                £{jobHistory.totalEarnings.toFixed(0)}
              </div>
            </div>
          </div>
        )}

        {/* Recommended Jobs */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Recommended Jobs For You ({recommendedJobs.length})
          </h2>

          {recommendedJobs.length === 0 ? (
            <div className="bg-white rounded-lg shadow p-12 text-center">
              <p className="text-4xl mb-4">🔍</p>
              <p className="text-lg font-medium text-gray-900 mb-2">No jobs available right now</p>
              <p className="text-gray-600 mb-6">Check back soon for new opportunities</p>
              <Link
                href="/cleaner/dashboard"
                className="inline-block bg-primary text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-600 transition"
              >
                Back to Dashboard
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {recommendedJobs.map((job) => (
                <div
                  key={job.id}
                  className="bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-xl font-bold text-gray-900">{job.jobType}</h3>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            job.priority === 'instant'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {job.priority === 'instant' ? '⚡ INSTANT' : '📅 SCHEDULED'}
                        </span>
                      </div>
                      <p className="text-gray-600 mb-2">{job.address}</p>
                      <p className="text-sm text-gray-500">{job.description}</p>
                    </div>

                    <div className="text-right ml-6">
                      <div className="text-3xl font-bold text-teal-600 mb-1">
                        £{job.suggestedPrice}
                      </div>
                      <div className="text-sm text-gray-500">
                        {job.estimatedDurationMinutes} mins
                      </div>
                    </div>
                  </div>

                  {/* Match Score */}
                  {job.recommendationScore !== undefined && job.recommendationScore > 0 && (
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold text-gray-700">Match Score</span>
                        <span className="text-lg font-bold text-teal-600">
                          {job.recommendationScore}%
                        </span>
                      </div>
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-teal-500 to-cyan-500 transition-all duration-500"
                          style={{ width: `${job.recommendationScore}%` }}
                        ></div>
                      </div>
                    </div>
                  )}

                  {/* Recommendation Reasons */}
                  {job.recommendationReasons && job.recommendationReasons.length > 0 && (
                    <div className="mb-4 flex flex-wrap gap-2">
                      {job.recommendationReasons.map((reason, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-teal-50 text-teal-700 rounded-full text-xs font-medium"
                        >
                          ✓ {reason}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Job Details */}
                  <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
                    <div className="flex items-center gap-1">
                      <span>📅</span>
                      <span>{job.requestedDate.toLocaleDateString()}</span>
                    </div>
                    {job.requestedTime && (
                      <div className="flex items-center gap-1">
                        <span>🕐</span>
                        <span>{job.requestedTime}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <span>👤</span>
                      <span>{job.clientName}</span>
                    </div>
                  </div>

                  {/* Action Button */}
                  <Link
                    href={`/cleaner/jobs/${job.id}`}
                    className="block w-full bg-primary text-white py-3 rounded-lg font-semibold text-center hover:bg-primary-600 transition"
                  >
                    View Details & Accept Job
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="mt-12 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-3">How Recommendations Work</h3>
          <ul className="text-sm text-blue-800 space-y-2">
            <li>🎯 Jobs are scored based on distance, experience, preferences, and pricing</li>
            <li>📊 Your job history helps us find the best matches</li>
            <li>⭐ Higher-rated cleaners get priority for premium jobs</li>
            <li>🔄 Recommendations update in real-time as new jobs are posted</li>
          </ul>
        </div>
      </main>
    </div>
  )
}
