'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { collection, query, where, getDocs, doc, updateDoc, arrayUnion, arrayRemove, getDoc } from 'firebase/firestore'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { User } from '@/lib/types'
import { VerificationBadges } from '@/components/VerificationBadge'

export default function FavoritesPage() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [favorites, setFavorites] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'client') {
      router.push('/')
      return
    }

    fetchFavorites()
  }, [userData, authLoading, router])

  const fetchFavorites = async () => {
    if (!userData?.clientProfile?.favoriteCleaners || !Array.isArray(userData.clientProfile.favoriteCleaners)) {
      setLoading(false)
      return
    }

    try {
      const favoriteIds = userData.clientProfile.favoriteCleaners
      if (favoriteIds.length === 0) {
        setLoading(false)
        return
      }

      // Fetch cleaner details
      const cleanersPromises = favoriteIds.map((cleanerId) =>
        getDoc(doc(db, 'users', cleanerId))
      )

      const cleanerDocs = await Promise.all(cleanersPromises)
      const cleanersList = cleanerDocs
        .filter((doc) => doc.exists())
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
          updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        })) as User[]

      setFavorites(cleanersList)
    } catch (error) {
      console.error('Error fetching favorites:', error)
      toast.error('Failed to load favorite cleaners')
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveFavorite = async (cleanerId: string) => {
    if (!userData) return

    try {
      await updateDoc(doc(db, 'users', userData.id), {
        'clientProfile.favoriteCleaners': arrayRemove(cleanerId),
      })

      setFavorites(favorites.filter((cleaner) => cleaner.id !== cleanerId))
      toast.success('Removed from favorites')
    } catch (error) {
      console.error('Error removing favorite:', error)
      toast.error('Failed to remove favorite')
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

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">⭐</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Favorite Cleaners</h1>
          <p className="text-gray-600">
            Quick access to your trusted cleaners
          </p>
        </div>

        {favorites.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <p className="text-4xl mb-4">💫</p>
            <p className="text-lg font-medium text-gray-900 mb-2">No favorite cleaners yet</p>
            <p className="text-gray-600 mb-6">
              Add cleaners to your favorites for quick booking
            </p>
            <Link
              href="/client/post-job"
              className="inline-block bg-primary text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-600 transition"
            >
              Post a Job
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {favorites.map((cleaner) => (
              <div key={cleaner.id} className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
                {/* Cleaner Card Header */}
                <div className="relative h-32 bg-gradient-to-r from-teal-600 to-cyan-600">
                  <div className="absolute -bottom-12 left-1/2 transform -translate-x-1/2">
                    <div className="w-24 h-24 rounded-full border-4 border-white overflow-hidden bg-white">
                      {cleaner.profilePicture ? (
                        <img
                          src={cleaner.profilePicture}
                          alt={cleaner.fullName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center text-white text-3xl font-bold">
                          {cleaner.fullName.charAt(0)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Cleaner Info */}
                <div className="pt-16 px-6 pb-6">
                  <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
                    {cleaner.fullName}
                  </h3>

                  {/* Level Badge */}
                  {cleaner.cleanerProfile?.level && (
                    <div className="flex justify-center mb-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          cleaner.cleanerProfile.level === 'gold'
                            ? 'bg-yellow-100 text-yellow-800'
                            : cleaner.cleanerProfile.level === 'silver'
                            ? 'bg-gray-200 text-gray-700'
                            : 'bg-orange-100 text-orange-700'
                        }`}
                      >
                        {cleaner.cleanerProfile.level.toUpperCase()}
                      </span>
                    </div>
                  )}

                  {/* Rating */}
                  {cleaner.cleanerProfile?.rating && (
                    <div className="flex items-center justify-center gap-2 mb-3">
                      <span className="text-yellow-500">⭐</span>
                      <span className="font-semibold text-gray-900">
                        {cleaner.cleanerProfile.rating.toFixed(1)}
                      </span>
                      <span className="text-sm text-gray-500">
                        ({cleaner.cleanerProfile.totalReviews || 0} reviews)
                      </span>
                    </div>
                  )}

                  {/* Verification Badges */}
                  <div className="flex justify-center mb-4">
                    <VerificationBadges
                      identityVerified={cleaner.cleanerProfile?.verification?.identityVerified}
                      backgroundCheckVerified={cleaner.cleanerProfile?.verification?.backgroundCheckVerified}
                      insuranceVerified={cleaner.cleanerProfile?.verification?.insuranceVerified}
                    />
                  </div>

                  {/* Bio */}
                  {cleaner.cleanerProfile?.bio && (
                    <p className="text-sm text-gray-600 text-center mb-4 line-clamp-2">
                      {cleaner.cleanerProfile.bio}
                    </p>
                  )}

                  {/* Stats */}
                  <div className="flex justify-around mb-4 py-3 bg-gray-50 rounded-lg">
                    <div className="text-center">
                      <div className="font-bold text-gray-900">
                        {cleaner.cleanerProfile?.totalJobs || 0}
                      </div>
                      <div className="text-xs text-gray-600">Jobs</div>
                    </div>
                    <div className="text-center">
                      <div className="font-bold text-gray-900">
                        {cleaner.cleanerProfile?.serviceRadiusMiles || 0}mi
                      </div>
                      <div className="text-xs text-gray-600">Radius</div>
                    </div>
                    <div className="text-center">
                      <div className={`font-bold ${cleaner.cleanerProfile?.isOnline ? 'text-green-600' : 'text-gray-400'}`}>
                        {cleaner.cleanerProfile?.isOnline ? 'Online' : 'Offline'}
                      </div>
                      <div className="text-xs text-gray-600">Status</div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2">
                    <Link
                      href={`/client/post-job?preferredCleaner=${cleaner.id}`}
                      className="block w-full bg-primary text-white py-2 rounded-lg font-semibold text-center hover:bg-primary-600 transition"
                    >
                      Book Now
                    </Link>
                    <button
                      onClick={() => handleRemoveFavorite(cleaner.id)}
                      className="w-full bg-gray-100 text-gray-700 py-2 rounded-lg font-semibold hover:bg-gray-200 transition"
                    >
                      Remove from Favorites
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Info Box */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-3">Benefits of Favorite Cleaners</h3>
          <ul className="text-sm text-blue-800 space-y-2">
            <li>• Quick access to cleaners you trust</li>
            <li>• Book directly with your preferred cleaner</li>
            <li>• Consistent quality and familiarity</li>
            <li>• Faster booking process</li>
          </ul>
        </div>
      </main>
    </div>
  )
}
