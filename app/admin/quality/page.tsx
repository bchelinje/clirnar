'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { collection, getDocs, query, orderBy } from 'firebase/firestore'
import Link from 'next/link'
import { QualityCheck, getPlatformQualityMetrics, QualityMetrics } from '@/lib/utils/quality-assurance'

export default function QualityAssurancePage() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [checks, setChecks] = useState<QualityCheck[]>([])
  const [metrics, setMetrics] = useState<QualityMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('all')

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'admin') {
      router.push('/')
      return
    }

    fetchQualityData()
  }, [userData, authLoading, router])

  const fetchQualityData = async () => {
    try {
      // Fetch all quality checks
      const checksQuery = query(
        collection(db, 'quality_checks'),
        orderBy('createdAt', 'desc')
      )

      const snapshot = await getDocs(checksQuery)
      const checksList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        sentAt: doc.data().sentAt?.toDate(),
        respondedAt: doc.data().respondedAt?.toDate(),
      })) as QualityCheck[]

      setChecks(checksList)

      // Fetch platform metrics
      const platformMetrics = await getPlatformQualityMetrics()
      setMetrics(platformMetrics)
    } catch (error) {
      console.error('Error fetching quality data:', error)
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

  const filteredChecks =
    filterStatus === 'all' ? checks : checks.filter((c) => c.status === filterStatus)

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white/80 backdrop-blur-md border-b border-teal-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <Link
              href="/admin/dashboard"
              className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-7 h-7 text-white">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
                </svg>
              </div>
              <span className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                Quality Assurance
              </span>
            </Link>
            <Link
              href="/admin/dashboard"
              className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
            >
              ← Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Quality Assurance Dashboard</h1>
          <p className="text-gray-600">Monitor service quality and customer satisfaction</p>
        </div>

        {/* Metrics */}
        {metrics && (
          <div className="grid md:grid-cols-3 lg:grid-cols-6 gap-6 mb-12">
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-sm text-gray-600 mb-1">Total Checks</div>
              <div className="text-3xl font-bold text-gray-900">{metrics.totalChecks}</div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-sm text-gray-600 mb-1">Response Rate</div>
              <div className="text-3xl font-bold text-teal-600">
                {metrics.responseRate.toFixed(0)}%
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-sm text-gray-600 mb-1">Avg Satisfaction</div>
              <div className="text-3xl font-bold text-yellow-600">
                {metrics.averageSatisfaction.toFixed(1)} ⭐
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-sm text-gray-600 mb-1">Issues Reported</div>
              <div className="text-3xl font-bold text-red-600">{metrics.issuesReported}</div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-sm text-gray-600 mb-1">Issues Resolved</div>
              <div className="text-3xl font-bold text-green-600">{metrics.issuesResolved}</div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-sm text-gray-600 mb-1">Follow-Ups Pending</div>
              <div className="text-3xl font-bold text-orange-600">{metrics.followUpsPending}</div>
            </div>
          </div>
        )}

        {/* Quality Checks Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-6 border-b flex items-center justify-between">
            <h2 className="text-xl font-semibold">Quality Checks</h2>

            {/* Filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="sent">Sent</option>
              <option value="responded">Responded</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          {filteredChecks.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-4xl mb-4">📋</p>
              <p className="text-lg font-medium text-gray-900 mb-2">No quality checks found</p>
              <p className="text-gray-600">Quality checks will appear here automatically after jobs are completed</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Check Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Job ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Issues
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Created
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Follow-Up
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredChecks.map((check) => (
                    <tr key={check.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900 capitalize">
                          {check.checkType.replace('_', ' ')}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-mono text-gray-600">
                          {check.jobId.slice(0, 8)}...
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            check.status === 'resolved'
                              ? 'bg-green-100 text-green-800'
                              : check.status === 'responded'
                              ? 'bg-blue-100 text-blue-800'
                              : check.status === 'sent'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {check.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {check.issuesReported && check.issuesReported.length > 0 ? (
                          <span className="text-red-600 font-semibold">
                            {check.issuesReported.length} issue(s)
                          </span>
                        ) : (
                          <span className="text-gray-400">None</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {check.createdAt.toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        {check.followUpRequired ? (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                            Required
                          </span>
                        ) : (
                          <span className="text-gray-400">No</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="mt-12 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-3">How Quality Assurance Works</h3>
          <ul className="text-sm text-blue-800 space-y-2">
            <li>✓ Automated checks sent after job completion, 24 hours, and 7 days</li>
            <li>✓ Client satisfaction ratings tracked automatically</li>
            <li>✓ Issues flagged for immediate follow-up</li>
            <li>✓ Cleaner performance metrics updated in real-time</li>
            <li>✓ Quality reports help identify improvement opportunities</li>
          </ul>
        </div>
      </main>
    </div>
  )
}
