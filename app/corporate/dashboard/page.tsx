'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { collection, query, where, getDocs, addDoc, updateDoc, doc } from 'firebase/firestore'
import Link from 'next/link'
import toast from 'react-hot-toast'

interface Location {
  id: string
  name: string
  address: string
  postcode: string
  contactPerson: string
  contactPhone: string
  isActive: boolean
  totalJobs: number
  monthlyBudget?: number
}

interface CorporateStats {
  totalLocations: number
  activeLocations: number
  totalJobs: number
  monthlySpend: number
  avgJobCost: number
  topLocation: string
}

export default function CorporateDashboard() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [locations, setLocations] = useState<Location[]>([])
  const [stats, setStats] = useState<CorporateStats>({
    totalLocations: 0,
    activeLocations: 0,
    totalJobs: 0,
    monthlySpend: 0,
    avgJobCost: 0,
    topLocation: '',
  })
  const [loading, setLoading] = useState(true)
  const [showAddLocation, setShowAddLocation] = useState(false)

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'client') {
      router.push('/')
      return
    }

    fetchCorporateData()
  }, [userData, authLoading, router])

  const fetchCorporateData = async () => {
    if (!userData) return

    try {
      // Fetch locations
      const locationsQuery = query(
        collection(db, 'corporate_locations'),
        where('companyId', '==', userData.id)
      )

      const snapshot = await getDocs(locationsQuery)
      const locationsList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Location[]

      setLocations(locationsList)

      // Calculate stats
      const activeLocations = locationsList.filter((l) => l.isActive).length
      const totalJobs = locationsList.reduce((sum, l) => sum + (l.totalJobs || 0), 0)

      setStats({
        totalLocations: locationsList.length,
        activeLocations,
        totalJobs,
        monthlySpend: 0, // Would be calculated from actual job data
        avgJobCost: 0,
        topLocation: locationsList[0]?.name || 'N/A',
      })
    } catch (error) {
      console.error('Error fetching corporate data:', error)
      toast.error('Failed to load corporate data')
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
              href="/client/dashboard"
              className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-7 h-7 text-white">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
                </svg>
              </div>
              <span className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                Corporate
              </span>
            </Link>
            <Link
              href="/client/dashboard"
              className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
            >
              ← Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Corporate Dashboard</h1>
            <p className="text-gray-600 mt-1">{userData?.fullName || 'Company Account'}</p>
          </div>
          <button
            onClick={() => setShowAddLocation(true)}
            className="bg-primary text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-600 transition"
          >
            + Add Location
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Total Locations</div>
            <div className="text-3xl font-bold text-gray-900">{stats.totalLocations}</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Active</div>
            <div className="text-3xl font-bold text-green-600">{stats.activeLocations}</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Total Jobs</div>
            <div className="text-3xl font-bold text-teal-600">{stats.totalJobs}</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Monthly Spend</div>
            <div className="text-3xl font-bold text-gray-900">£{stats.monthlySpend.toFixed(0)}</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Avg Job Cost</div>
            <div className="text-3xl font-bold text-gray-900">£{stats.avgJobCost.toFixed(0)}</div>
          </div>
        </div>

        {/* Locations Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold">Locations</h2>
          </div>

          {locations.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <p className="text-4xl mb-4">🏢</p>
              <p className="text-lg font-medium mb-2">No locations added yet</p>
              <p className="text-sm">Add your first location to get started</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Location Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Address
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Jobs
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {locations.map((location) => (
                    <tr key={location.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{location.name}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-600">{location.address}</div>
                        <div className="text-xs text-gray-500">{location.postcode}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-600">{location.contactPerson}</div>
                        <div className="text-xs text-gray-500">{location.contactPhone}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">{location.totalJobs || 0}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            location.isActive
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {location.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <Link
                            href={`/corporate/locations/${location.id}`}
                            className="text-teal-600 hover:text-teal-700 font-medium text-sm"
                          >
                            View
                          </Link>
                          <Link
                            href={`/client/post-job?location=${location.id}`}
                            className="text-teal-600 hover:text-teal-700 font-medium text-sm"
                          >
                            Book
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Benefits */}
        <div className="mt-8 grid md:grid-cols-3 gap-6">
          <div className="bg-gradient-to-br from-teal-50 to-cyan-50 p-6 rounded-lg border border-teal-200">
            <div className="text-4xl mb-4">💰</div>
            <h3 className="font-semibold text-gray-900 mb-2">Volume Discounts</h3>
            <p className="text-sm text-gray-700">
              Save 15% on all bookings with 10+ locations
            </p>
          </div>
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-lg border border-purple-200">
            <div className="text-4xl mb-4">📊</div>
            <h3 className="font-semibold text-gray-900 mb-2">Consolidated Billing</h3>
            <p className="text-sm text-gray-700">
              One invoice for all locations, monthly or quarterly
            </p>
          </div>
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200">
            <div className="text-4xl mb-4">🎯</div>
            <h3 className="font-semibold text-gray-900 mb-2">Dedicated Support</h3>
            <p className="text-sm text-gray-700">
              Priority support with account manager
            </p>
          </div>
        </div>
      </main>

      {/* Add Location Modal */}
      {showAddLocation && (
        <AddLocationModal
          onClose={() => setShowAddLocation(false)}
          onSuccess={() => {
            setShowAddLocation(false)
            fetchCorporateData()
          }}
          companyId={userData?.id || ''}
        />
      )}
    </div>
  )
}

interface AddLocationModalProps {
  onClose: () => void
  onSuccess: () => void
  companyId: string
}

function AddLocationModal({ onClose, onSuccess, companyId }: AddLocationModalProps) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    postcode: '',
    contactPerson: '',
    contactPhone: '',
    monthlyBudget: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      await addDoc(collection(db, 'corporate_locations'), {
        ...formData,
        companyId,
        isActive: true,
        totalJobs: 0,
        monthlyBudget: parseFloat(formData.monthlyBudget) || 0,
        createdAt: new Date(),
      })

      toast.success('Location added successfully')
      onSuccess()
    } catch (error) {
      console.error('Error adding location:', error)
      toast.error('Failed to add location')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-2xl w-full p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Add New Location</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Head Office, Branch 1, etc."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white text-gray-900 placeholder-gray-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Address *
            </label>
            <input
              type="text"
              required
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Full address"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white text-gray-900 placeholder-gray-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Postcode *
            </label>
            <input
              type="text"
              required
              value={formData.postcode}
              onChange={(e) => setFormData({ ...formData, postcode: e.target.value })}
              placeholder="SW1A 1AA"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white text-gray-900 placeholder-gray-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Contact Person *
              </label>
              <input
                type="text"
                required
                value={formData.contactPerson}
                onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                placeholder="John Smith"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white text-gray-900 placeholder-gray-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Contact Phone *
              </label>
              <input
                type="tel"
                required
                value={formData.contactPhone}
                onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                placeholder="07xxx xxx xxx"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white text-gray-900 placeholder-gray-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Monthly Budget (Optional)
            </label>
            <input
              type="number"
              value={formData.monthlyBudget}
              onChange={(e) => setFormData({ ...formData, monthlyBudget: e.target.value })}
              placeholder="1000"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white text-gray-900 placeholder-gray-400"
            />
          </div>

          <div className="flex gap-3 mt-6">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary-600 transition disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add Location'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
