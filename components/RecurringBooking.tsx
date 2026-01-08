'use client'

import { useState } from 'react'

export interface RecurringSchedule {
  enabled: boolean
  frequency: 'weekly' | 'biweekly' | 'monthly'
  daysOfWeek?: number[] // 0-6 (Sunday-Saturday) for weekly/biweekly
  dayOfMonth?: number // 1-31 for monthly
  endDate?: Date
  occurrences?: number
}

interface RecurringBookingProps {
  schedule: RecurringSchedule
  onScheduleChange: (schedule: RecurringSchedule) => void
  startDate?: Date
}

export default function RecurringBooking({
  schedule,
  onScheduleChange,
  startDate = new Date(),
}: RecurringBookingProps) {
  const [showAdvanced, setShowAdvanced] = useState(false)

  const handleToggleRecurring = () => {
    onScheduleChange({
      ...schedule,
      enabled: !schedule.enabled,
    })
  }

  const handleFrequencyChange = (frequency: RecurringSchedule['frequency']) => {
    const newSchedule: RecurringSchedule = {
      ...schedule,
      frequency,
    }

    // Set default values based on frequency
    if (frequency === 'weekly' || frequency === 'biweekly') {
      newSchedule.daysOfWeek = [startDate.getDay()]
      newSchedule.dayOfMonth = undefined
    } else if (frequency === 'monthly') {
      newSchedule.dayOfMonth = startDate.getDate()
      newSchedule.daysOfWeek = undefined
    }

    onScheduleChange(newSchedule)
  }

  const handleDayOfWeekToggle = (day: number) => {
    const currentDays = schedule.daysOfWeek || []
    let newDays: number[]

    if (currentDays.includes(day)) {
      newDays = currentDays.filter((d) => d !== day)
    } else {
      newDays = [...currentDays, day].sort()
    }

    if (newDays.length === 0) {
      newDays = [startDate.getDay()] // Keep at least one day
    }

    onScheduleChange({
      ...schedule,
      daysOfWeek: newDays,
    })
  }

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const calculateTotalCost = () => {
    if (!schedule.enabled || !schedule.occurrences) return null

    // This would be replaced with actual job price
    const singleJobPrice = 50 // Example price
    const discount = schedule.frequency === 'weekly' ? 0.1 : schedule.frequency === 'biweekly' ? 0.05 : 0
    const pricePerJob = singleJobPrice * (1 - discount)
    const total = pricePerJob * schedule.occurrences

    return {
      singleJobPrice,
      discount: discount * 100,
      pricePerJob,
      total,
    }
  }

  const pricing = calculateTotalCost()

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Recurring Booking</h3>
          <p className="text-sm text-gray-600">Save time and money with regular bookings</p>
        </div>
        <button
          type="button"
          onClick={handleToggleRecurring}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            schedule.enabled ? 'bg-teal-600' : 'bg-gray-200'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              schedule.enabled ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {schedule.enabled && (
        <div className="space-y-6">
          {/* Frequency Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              How often?
            </label>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handleFrequencyChange('weekly')}
                className={`p-4 rounded-lg border-2 transition-all ${
                  schedule.frequency === 'weekly'
                    ? 'border-teal-600 bg-teal-50 text-teal-900'
                    : 'border-gray-200 hover:border-teal-300'
                }`}
              >
                <div className="text-2xl mb-2">📅</div>
                <div className="font-semibold">Weekly</div>
                <div className="text-xs text-gray-600 mt-1">Save 10%</div>
              </button>

              <button
                type="button"
                onClick={() => handleFrequencyChange('biweekly')}
                className={`p-4 rounded-lg border-2 transition-all ${
                  schedule.frequency === 'biweekly'
                    ? 'border-teal-600 bg-teal-50 text-teal-900'
                    : 'border-gray-200 hover:border-teal-300'
                }`}
              >
                <div className="text-2xl mb-2">📆</div>
                <div className="font-semibold">Bi-weekly</div>
                <div className="text-xs text-gray-600 mt-1">Save 5%</div>
              </button>

              <button
                type="button"
                onClick={() => handleFrequencyChange('monthly')}
                className={`p-4 rounded-lg border-2 transition-all ${
                  schedule.frequency === 'monthly'
                    ? 'border-teal-600 bg-teal-50 text-teal-900'
                    : 'border-gray-200 hover:border-teal-300'
                }`}
              >
                <div className="text-2xl mb-2">🗓️</div>
                <div className="font-semibold">Monthly</div>
                <div className="text-xs text-gray-600 mt-1">Flexible</div>
              </button>
            </div>
          </div>

          {/* Days Selection (for weekly/biweekly) */}
          {(schedule.frequency === 'weekly' || schedule.frequency === 'biweekly') && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Which days?
              </label>
              <div className="grid grid-cols-7 gap-2">
                {dayNames.map((day, index) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleDayOfWeekToggle(index)}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      schedule.daysOfWeek?.includes(index)
                        ? 'border-teal-600 bg-teal-50 text-teal-900 font-bold'
                        : 'border-gray-200 hover:border-teal-300'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Day of Month Selection (for monthly) */}
          {schedule.frequency === 'monthly' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Day of month
              </label>
              <select
                value={schedule.dayOfMonth || startDate.getDate()}
                onChange={(e) =>
                  onScheduleChange({
                    ...schedule,
                    dayOfMonth: parseInt(e.target.value),
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                  <option key={day} value={day}>
                    {day}
                    {day === 1 ? 'st' : day === 2 ? 'nd' : day === 3 ? 'rd' : 'th'} of the month
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Duration */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              How long?
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-600 mb-2">Number of bookings</label>
                <input
                  type="number"
                  min="2"
                  max="52"
                  value={schedule.occurrences || 4}
                  onChange={(e) =>
                    onScheduleChange({
                      ...schedule,
                      occurrences: parseInt(e.target.value),
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-2">Or end date</label>
                <input
                  type="date"
                  value={schedule.endDate?.toISOString().split('T')[0] || ''}
                  onChange={(e) =>
                    onScheduleChange({
                      ...schedule,
                      endDate: e.target.value ? new Date(e.target.value) : undefined,
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
          </div>

          {/* Pricing Summary */}
          {pricing && (
            <div className="bg-gradient-to-r from-teal-50 to-cyan-50 p-6 rounded-lg border border-teal-200">
              <h4 className="font-semibold text-gray-900 mb-4">Pricing Summary</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Single booking:</span>
                  <span className="font-medium">£{pricing.singleJobPrice.toFixed(2)}</span>
                </div>
                {pricing.discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Recurring discount ({pricing.discount}%):</span>
                    <span className="font-medium">
                      -£{(pricing.singleJobPrice - pricing.pricePerJob).toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">Price per booking:</span>
                  <span className="font-medium">£{pricing.pricePerJob.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Number of bookings:</span>
                  <span className="font-medium">{schedule.occurrences}</span>
                </div>
                <div className="border-t border-teal-300 pt-2 mt-2"></div>
                <div className="flex justify-between text-lg">
                  <span className="font-bold text-gray-900">Total:</span>
                  <span className="font-bold text-teal-700">£{pricing.total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-semibold text-blue-900 text-sm mb-2">How it works</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Same cleaner for all bookings (when possible)</li>
              <li>• Cancel or skip individual bookings anytime</li>
              <li>• Update schedule preferences as needed</li>
              <li>• Pay upfront or per booking (your choice)</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
