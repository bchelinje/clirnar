'use client'

import { useState } from 'react'
import { JobType, JobPriority } from '@/lib/types'

export interface FilterOptions {
  search: string
  jobTypes: JobType[]
  priority: JobPriority | ''
  minPrice: number
  maxPrice: number
  minRating: number
  maxDistance: number
  verifiedOnly: boolean
  insuranceRequired: boolean
  backgroundCheckRequired: boolean
  sortBy: 'price_low' | 'price_high' | 'rating' | 'distance' | 'date'
}

interface AdvancedFiltersProps {
  filters: FilterOptions
  onFiltersChange: (filters: FilterOptions) => void
  showCleanerFilters?: boolean
}

export default function AdvancedFilters({
  filters,
  onFiltersChange,
  showCleanerFilters = false,
}: AdvancedFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const jobTypeOptions: { value: JobType; label: string; icon: string }[] = [
    { value: 'home', label: 'Home', icon: '🏠' },
    { value: 'office', label: 'Office', icon: '🏢' },
    { value: 'deepClean', label: 'Deep Clean', icon: '✨' },
    { value: 'moveInOut', label: 'Move In/Out', icon: '📦' },
    { value: 'postConstruction', label: 'Post Construction', icon: '🏗️' },
    { value: 'other', label: 'Other', icon: '🧹' },
  ]

  const toggleJobType = (jobType: JobType) => {
    const currentTypes = filters.jobTypes || []
    let newTypes: JobType[]

    if (currentTypes.includes(jobType)) {
      newTypes = currentTypes.filter((t) => t !== jobType)
    } else {
      newTypes = [...currentTypes, jobType]
    }

    onFiltersChange({ ...filters, jobTypes: newTypes })
  }

  const resetFilters = () => {
    onFiltersChange({
      search: '',
      jobTypes: [],
      priority: '',
      minPrice: 0,
      maxPrice: 500,
      minRating: 0,
      maxDistance: 50,
      verifiedOnly: false,
      insuranceRequired: false,
      backgroundCheckRequired: false,
      sortBy: 'date',
    })
  }

  const activeFiltersCount = () => {
    let count = 0
    if (filters.search) count++
    if (filters.jobTypes.length > 0) count++
    if (filters.priority) count++
    if (filters.minPrice > 0) count++
    if (filters.maxPrice < 500) count++
    if (filters.minRating > 0) count++
    if (filters.maxDistance < 50) count++
    if (filters.verifiedOnly) count++
    if (filters.insuranceRequired) count++
    if (filters.backgroundCheckRequired) count++
    return count
  }

  return (
    <div className="bg-white rounded-xl shadow-lg">
      {/* Filter Header */}
      <div className="p-4 border-b flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h3 className="text-lg font-bold text-gray-900">Filters</h3>
          {activeFiltersCount() > 0 && (
            <span className="px-2 py-1 bg-teal-100 text-teal-700 text-xs font-bold rounded-full">
              {activeFiltersCount()}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {activeFiltersCount() > 0 && (
            <button
              onClick={resetFilters}
              className="text-sm text-teal-600 hover:text-teal-700 font-medium"
            >
              Reset
            </button>
          )}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <svg
              className={`w-5 h-5 text-gray-600 transition-transform ${
                isExpanded ? 'rotate-180' : ''
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Search Bar - Always Visible */}
      <div className="p-4">
        <div className="relative">
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
            placeholder="Search by address, description, or name..."
            className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          />
          <svg
            className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
      </div>

      {/* Advanced Filters - Expandable */}
      {isExpanded && (
        <div className="p-4 pt-0 space-y-6">
          {/* Job Type Filter */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-3">Job Type</label>
            <div className="grid grid-cols-3 gap-2">
              {jobTypeOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => toggleJobType(option.value)}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    filters.jobTypes.includes(option.value)
                      ? 'border-teal-600 bg-teal-50'
                      : 'border-gray-200 hover:border-teal-300'
                  }`}
                >
                  <div className="text-2xl mb-1">{option.icon}</div>
                  <div className="text-xs font-medium">{option.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Priority Filter */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-3">Priority</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onFiltersChange({ ...filters, priority: '' })}
                className={`p-3 rounded-lg border-2 transition-all ${
                  filters.priority === ''
                    ? 'border-teal-600 bg-teal-50'
                    : 'border-gray-200 hover:border-teal-300'
                }`}
              >
                <div className="text-sm font-medium">All</div>
              </button>
              <button
                type="button"
                onClick={() => onFiltersChange({ ...filters, priority: 'instant' })}
                className={`p-3 rounded-lg border-2 transition-all ${
                  filters.priority === 'instant'
                    ? 'border-teal-600 bg-teal-50'
                    : 'border-gray-200 hover:border-teal-300'
                }`}
              >
                <div className="text-xl mb-1">⚡</div>
                <div className="text-xs font-medium">Instant</div>
              </button>
              <button
                type="button"
                onClick={() => onFiltersChange({ ...filters, priority: 'scheduled' })}
                className={`p-3 rounded-lg border-2 transition-all ${
                  filters.priority === 'scheduled'
                    ? 'border-teal-600 bg-teal-50'
                    : 'border-gray-200 hover:border-teal-300'
                }`}
              >
                <div className="text-xl mb-1">📅</div>
                <div className="text-xs font-medium">Scheduled</div>
              </button>
            </div>
          </div>

          {/* Price Range */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-3">
              Price Range: £{filters.minPrice} - £{filters.maxPrice}
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="0"
                max="500"
                value={filters.minPrice}
                onChange={(e) =>
                  onFiltersChange({ ...filters, minPrice: parseInt(e.target.value) })
                }
                className="flex-1"
              />
              <input
                type="range"
                min="0"
                max="500"
                value={filters.maxPrice}
                onChange={(e) =>
                  onFiltersChange({ ...filters, maxPrice: parseInt(e.target.value) })
                }
                className="flex-1"
              />
            </div>
          </div>

          {/* Distance */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-3">
              Maximum Distance: {filters.maxDistance} miles
            </label>
            <input
              type="range"
              min="1"
              max="50"
              value={filters.maxDistance}
              onChange={(e) =>
                onFiltersChange({ ...filters, maxDistance: parseInt(e.target.value) })
              }
              className="w-full"
            />
          </div>

          {/* Cleaner-specific filters */}
          {showCleanerFilters && (
            <>
              {/* Rating */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-3">
                  Minimum Rating
                </label>
                <div className="flex gap-2">
                  {[0, 3, 4, 4.5].map((rating) => (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => onFiltersChange({ ...filters, minRating: rating })}
                      className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                        filters.minRating === rating
                          ? 'border-teal-600 bg-teal-50'
                          : 'border-gray-200 hover:border-teal-300'
                      }`}
                    >
                      <div className="text-sm font-medium">
                        {rating === 0 ? 'Any' : `${rating}+ ⭐`}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Verification Filters */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-3">
                  Verification
                </label>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-3 rounded-lg border-2 border-gray-200 hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.verifiedOnly}
                      onChange={(e) =>
                        onFiltersChange({ ...filters, verifiedOnly: e.target.checked })
                      }
                      className="w-5 h-5 text-teal-600 rounded focus:ring-teal-500"
                    />
                    <span className="text-sm font-medium">Verified cleaners only</span>
                  </label>
                  <label className="flex items-center gap-3 p-3 rounded-lg border-2 border-gray-200 hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.backgroundCheckRequired}
                      onChange={(e) =>
                        onFiltersChange({
                          ...filters,
                          backgroundCheckRequired: e.target.checked,
                        })
                      }
                      className="w-5 h-5 text-teal-600 rounded focus:ring-teal-500"
                    />
                    <span className="text-sm font-medium">Background check required</span>
                  </label>
                  <label className="flex items-center gap-3 p-3 rounded-lg border-2 border-gray-200 hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.insuranceRequired}
                      onChange={(e) =>
                        onFiltersChange({ ...filters, insuranceRequired: e.target.checked })
                      }
                      className="w-5 h-5 text-teal-600 rounded focus:ring-teal-500"
                    />
                    <span className="text-sm font-medium">Insurance required</span>
                  </label>
                </div>
              </div>
            </>
          )}

          {/* Sort By */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-3">Sort By</label>
            <select
              value={filters.sortBy}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  sortBy: e.target.value as FilterOptions['sortBy'],
                })
              }
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            >
              <option value="date">Newest First</option>
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
              {showCleanerFilters && <option value="rating">Highest Rated</option>}
              <option value="distance">Nearest First</option>
            </select>
          </div>
        </div>
      )}
    </div>
  )
}
