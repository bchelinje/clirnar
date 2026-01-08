'use client'

import { useState, useEffect } from 'react'
import { postcodeService, PostcodeResult } from '@/lib/services/postcodeService'

interface PostcodeAutocompleteProps {
  value: string
  onChange: (value: string) => void
  onSelect: (result: PostcodeResult) => void
  label?: string
  placeholder?: string
  required?: boolean
}

export default function PostcodeAutocomplete({
  value,
  onChange,
  onSelect,
  label = 'UK Postcode',
  placeholder = 'e.g., SW1A 1AA',
  required = false,
}: PostcodeAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (value.length < 2) {
        setSuggestions([])
        return
      }

      setIsLoading(true)
      try {
        const results = await postcodeService.autocomplete(value)
        setSuggestions(results)
        setShowSuggestions(true)
      } catch (error) {
        console.error('Error fetching suggestions:', error)
        setSuggestions([])
      } finally {
        setIsLoading(false)
      }
    }

    const debounce = setTimeout(() => {
      fetchSuggestions()
    }, 300)

    return () => clearTimeout(debounce)
  }, [value])

  const handleSelect = async (postcode: string) => {
    onChange(postcode)
    setShowSuggestions(false)
    setSuggestions([])

    const details = await postcodeService.getPostcodeDetails(postcode)
    if (details) {
      onSelect(details)
    }
  }

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          onFocus={() => value.length >= 2 && setSuggestions.length > 0 && setShowSuggestions(true)}
          required={required}
          className="w-full px-4 py-2 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-gray-900 bg-white placeholder:text-gray-400"
          placeholder={placeholder}
          style={{ color: '#111827' }}
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        )}
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-10 w-full mt-1 bg-white border-2 border-teal-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
          {suggestions.map((postcode, index) => (
            <button
              key={index}
              type="button"
              onClick={() => handleSelect(postcode)}
              className="w-full px-4 py-3 text-left hover:bg-teal-50 transition cursor-pointer flex items-center gap-2 text-gray-900 font-medium border-b border-gray-100 last:border-b-0"
              style={{ color: '#111827' }}
            >
              <span className="text-teal-600">📍</span>
              <span>{postcodeService.formatPostcode(postcode)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
