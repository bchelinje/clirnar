'use client'

import { useState } from 'react'
import { useRequirements } from '@/lib/hooks/useRequirements'

interface RequirementsMultiSelectProps {
  selectedRequirements: string[]
  onChange: (requirements: string[]) => void
}

export default function RequirementsMultiSelect({
  selectedRequirements,
  onChange,
}: RequirementsMultiSelectProps) {
  const { requirements, loading } = useRequirements()
  const [isOpen, setIsOpen] = useState(false)

  const toggleRequirement = (label: string) => {
    if (selectedRequirements.includes(label)) {
      onChange(selectedRequirements.filter((r) => r !== label))
    } else {
      onChange([...selectedRequirements, label])
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-gray-500">
        <div className="animate-spin h-5 w-5 border-2 border-teal-600 border-t-transparent rounded-full" />
        <span className="text-sm">Loading requirements...</span>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <label className="block text-sm font-semibold text-gray-700">
        Requirements (Optional)
      </label>

      {/* Dropdown */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-900 bg-white flex items-center justify-between"
        >
          <span className="text-gray-600">
            {selectedRequirements.length === 0
              ? 'Select requirements...'
              : `${selectedRequirements.length} selected`}
          </span>
          <svg
            className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className="absolute z-10 w-full mt-2 bg-white border-2 border-teal-200 rounded-xl shadow-xl max-h-60 overflow-y-auto">
            {requirements.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                <p className="text-sm">No requirements available</p>
                <p className="text-xs mt-1">Contact admin to add requirements</p>
              </div>
            ) : (
              requirements.map((req) => (
                <label
                  key={req.id}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-teal-50 cursor-pointer transition-colors border-b border-gray-100 last:border-0"
                >
                  <input
                    type="checkbox"
                    checked={selectedRequirements.includes(req.label)}
                    onChange={() => toggleRequirement(req.label)}
                    className="w-5 h-5 text-teal-600 border-gray-300 rounded focus:ring-teal-500 focus:ring-2"
                  />
                  <span className="text-gray-900 font-medium">{req.label}</span>
                </label>
              ))
            )}
          </div>
        )}
      </div>

      {/* Selected Requirements Display */}
      {selectedRequirements.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedRequirements.map((req, index) => (
            <span
              key={index}
              className="inline-flex items-center gap-1 px-3 py-1 bg-teal-100 text-teal-700 rounded-full text-sm font-medium"
            >
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
              {req}
              <button
                type="button"
                onClick={() => toggleRequirement(req)}
                className="ml-1 text-teal-700 hover:text-teal-900 font-bold"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
