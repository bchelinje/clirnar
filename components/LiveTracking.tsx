'use client'

import { useEffect, useState } from 'react'
import { Job } from '@/lib/types'
import { calculateDistance } from '@/lib/utils/distance'

interface LiveTrackingProps {
  job: Job
  cleanerLocation?: {
    latitude: number
    longitude: number
    lastUpdate?: Date
  }
  onLocationUpdate?: (location: { latitude: number; longitude: number }) => void
}

interface ETAInfo {
  distance: number
  estimatedMinutes: number
  status: 'on_way' | 'arrived' | 'in_progress' | 'completed'
}

export default function LiveTracking({
  job,
  cleanerLocation,
  onLocationUpdate,
}: LiveTrackingProps) {
  const [eta, setEta] = useState<ETAInfo | null>(null)
  const [isTracking, setIsTracking] = useState(false)

  useEffect(() => {
    if (job.status === 'accepted' && cleanerLocation && job.location) {
      const distance = calculateDistance(
        cleanerLocation.latitude,
        cleanerLocation.longitude,
        job.location.latitude,
        job.location.longitude
      )

      // Average speed in city: 20 mph = 0.33 miles/minute
      const estimatedMinutes = Math.ceil(distance / 0.33)

      let status: ETAInfo['status'] = 'on_way'
      if (distance < 0.1) {
        status = 'arrived'
      } else if (job.status === 'in_progress') {
        status = 'in_progress'
      } else if (job.status === 'completed') {
        status = 'completed'
      }

      setEta({
        distance,
        estimatedMinutes,
        status,
      })
    }
  }, [cleanerLocation, job])

  const startTracking = () => {
    setIsTracking(true)

    if (navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          }
          onLocationUpdate?.(location)
        },
        (error) => {
          console.error('Error getting location:', error)
          setIsTracking(false)
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0,
        }
      )

      // Clean up on unmount
      return () => {
        navigator.geolocation.clearWatch(watchId)
      }
    }
  }

  const getStatusColor = () => {
    switch (eta?.status) {
      case 'on_way':
        return 'bg-blue-500'
      case 'arrived':
        return 'bg-green-500'
      case 'in_progress':
        return 'bg-yellow-500'
      case 'completed':
        return 'bg-gray-500'
      default:
        return 'bg-gray-400'
    }
  }

  const getStatusText = () => {
    switch (eta?.status) {
      case 'on_way':
        return 'On the way'
      case 'arrived':
        return 'Arrived at location'
      case 'in_progress':
        return 'Cleaning in progress'
      case 'completed':
        return 'Job completed'
      default:
        return 'Status unknown'
    }
  }

  const formatETA = (minutes: number) => {
    if (minutes < 1) return 'Arriving now'
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''}`

    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60

    if (remainingMinutes === 0) {
      return `${hours} hour${hours > 1 ? 's' : ''}`
    }

    return `${hours}h ${remainingMinutes}m`
  }

  if (job.status !== 'accepted' && job.status !== 'in_progress') {
    return null
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-gray-900">Live Tracking</h3>
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${getStatusColor()} bg-opacity-10`}>
          <div className={`w-2 h-2 rounded-full ${getStatusColor()} animate-pulse`}></div>
          <span className={`text-sm font-semibold ${getStatusColor().replace('bg-', 'text-')}`}>
            {getStatusText()}
          </span>
        </div>
      </div>

      {/* Map Placeholder */}
      <div className="relative h-64 bg-gradient-to-br from-teal-50 to-cyan-50 rounded-lg mb-6 overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-6xl mb-4">🗺️</div>
            <p className="text-gray-600 font-medium">Map View</p>
            <p className="text-sm text-gray-500">Google Maps integration ready</p>
          </div>
        </div>

        {/* Cleaner Marker */}
        {cleanerLocation && (
          <div className="absolute top-4 left-4 bg-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
            <div className="w-3 h-3 bg-teal-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-semibold text-gray-900">Cleaner Location</span>
          </div>
        )}
      </div>

      {/* ETA Information */}
      {eta && eta.status === 'on_way' && (
        <div className="bg-gradient-to-r from-teal-50 to-cyan-50 p-6 rounded-lg border border-teal-200 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-gray-600 mb-1">Estimated Arrival</p>
              <p className="text-3xl font-bold text-teal-700">{formatETA(eta.estimatedMinutes)}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600 mb-1">Distance</p>
              <p className="text-2xl font-bold text-gray-900">{eta.distance.toFixed(1)} mi</p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="relative h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-teal-500 to-cyan-500 transition-all duration-500"
              style={{ width: `${Math.max(10, 100 - (eta.distance * 20))}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Cleaner Info */}
      <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg mb-4">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center text-white font-bold text-xl">
          {job.cleanerName?.charAt(0) || 'C'}
        </div>
        <div className="flex-1">
          <p className="font-semibold text-gray-900">{job.cleanerName || 'Cleaner'}</p>
          <p className="text-sm text-gray-600">
            {cleanerLocation?.lastUpdate
              ? `Updated ${new Date(cleanerLocation.lastUpdate).toLocaleTimeString()}`
              : 'No recent updates'}
          </p>
        </div>
      </div>

      {/* Status Timeline */}
      <div className="space-y-3">
        <h4 className="font-semibold text-gray-900 text-sm mb-3">Progress</h4>

        <div className="flex items-start gap-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            job.acceptedAt ? 'bg-green-500' : 'bg-gray-300'
          }`}>
            {job.acceptedAt && <span className="text-white font-bold">✓</span>}
          </div>
          <div>
            <p className="font-medium text-gray-900">Job Accepted</p>
            {job.acceptedAt && (
              <p className="text-xs text-gray-500">
                {new Date(job.acceptedAt).toLocaleString()}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            eta?.status === 'arrived' || job.startedAt ? 'bg-green-500' : 'bg-gray-300'
          }`}>
            {(eta?.status === 'arrived' || job.startedAt) && <span className="text-white font-bold">✓</span>}
          </div>
          <div>
            <p className="font-medium text-gray-900">Cleaner Arrived</p>
            {eta?.status === 'arrived' && !job.startedAt && (
              <p className="text-xs text-teal-600 font-semibold">Just arrived!</p>
            )}
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            job.startedAt ? 'bg-green-500' : 'bg-gray-300'
          }`}>
            {job.startedAt && <span className="text-white font-bold">✓</span>}
          </div>
          <div>
            <p className="font-medium text-gray-900">Cleaning Started</p>
            {job.startedAt && (
              <p className="text-xs text-gray-500">
                {new Date(job.startedAt).toLocaleString()}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            job.completedAt ? 'bg-green-500' : 'bg-gray-300'
          }`}>
            {job.completedAt && <span className="text-white font-bold">✓</span>}
          </div>
          <div>
            <p className="font-medium text-gray-900">Job Completed</p>
            {job.completedAt && (
              <p className="text-xs text-gray-500">
                {new Date(job.completedAt).toLocaleString()}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Contact Button */}
      <div className="mt-6 pt-6 border-t">
        <button className="w-full bg-teal-600 text-white py-3 rounded-lg font-semibold hover:bg-teal-700 transition flex items-center justify-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          Message Cleaner
        </button>
      </div>
    </div>
  )
}
