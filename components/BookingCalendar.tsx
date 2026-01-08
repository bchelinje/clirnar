'use client'

import { useState } from 'react'

interface TimeSlot {
  time: string
  available: boolean
}

interface BookingCalendarProps {
  selectedDate: Date | null
  selectedTime: string
  onDateSelect: (date: Date) => void
  onTimeSelect: (time: string) => void
  minDate?: Date
  unavailableDates?: Date[]
  unavailableTimeSlots?: string[]
}

export default function BookingCalendar({
  selectedDate,
  selectedTime,
  onDateSelect,
  onTimeSelect,
  minDate = new Date(),
  unavailableDates = [],
  unavailableTimeSlots = [],
}: BookingCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date())

  // Generate time slots (8 AM to 8 PM, every hour)
  const timeSlots: TimeSlot[] = []
  for (let hour = 8; hour <= 20; hour++) {
    const time = `${hour.toString().padStart(2, '0')}:00`
    const time30 = `${hour.toString().padStart(2, '0')}:30`

    timeSlots.push({
      time,
      available: !unavailableTimeSlots.includes(time),
    })

    if (hour < 20) {
      timeSlots.push({
        time: time30,
        available: !unavailableTimeSlots.includes(time30),
      })
    }
  }

  // Get days in month
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()

    return { daysInMonth, startingDayOfWeek }
  }

  const isDateUnavailable = (date: Date) => {
    // Check if date is in the past
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (date < today) return true

    // Check if date is before minDate
    if (minDate) {
      const min = new Date(minDate)
      min.setHours(0, 0, 0, 0)
      if (date < min) return true
    }

    // Check if date is in unavailableDates
    return unavailableDates.some(
      (unavailableDate) =>
        unavailableDate.getDate() === date.getDate() &&
        unavailableDate.getMonth() === date.getMonth() &&
        unavailableDate.getFullYear() === date.getFullYear()
    )
  }

  const isDateSelected = (date: Date) => {
    if (!selectedDate) return false
    return (
      date.getDate() === selectedDate.getDate() &&
      date.getMonth() === selectedDate.getMonth() &&
      date.getFullYear() === selectedDate.getFullYear()
    )
  }

  const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentMonth)

  const days = []
  // Empty cells before month starts
  for (let i = 0; i < startingDayOfWeek; i++) {
    days.push(<div key={`empty-${i}`} className="p-2"></div>)
  }

  // Days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day)
    const unavailable = isDateUnavailable(date)
    const selected = isDateSelected(date)

    days.push(
      <button
        key={day}
        type="button"
        disabled={unavailable}
        onClick={() => !unavailable && onDateSelect(date)}
        className={`p-2 rounded-lg text-sm font-medium transition-all ${
          selected
            ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-lg'
            : unavailable
            ? 'text-gray-300 cursor-not-allowed'
            : 'text-gray-700 hover:bg-teal-50 hover:text-teal-600'
        }`}
      >
        {day}
      </button>
    )
  }

  const previousMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)
    )
  }

  const nextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)
    )
  }

  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      {/* Calendar Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={previousMonth}
          className="p-2 hover:bg-gray-100 rounded-lg transition"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h3 className="text-lg font-bold text-gray-900">
          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </h3>
        <button
          type="button"
          onClick={nextMonth}
          className="p-2 hover:bg-gray-100 rounded-lg transition"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Day labels */}
      <div className="grid grid-cols-7 gap-2 mb-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} className="text-center text-xs font-semibold text-gray-500 p-2">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar days */}
      <div className="grid grid-cols-7 gap-2 mb-6">{days}</div>

      {/* Time Slots */}
      {selectedDate && (
        <div className="border-t pt-6">
          <h4 className="text-sm font-semibold text-gray-900 mb-4">Select Time</h4>
          <div className="grid grid-cols-4 gap-2 max-h-60 overflow-y-auto">
            {timeSlots.map((slot) => (
              <button
                key={slot.time}
                type="button"
                disabled={!slot.available}
                onClick={() => slot.available && onTimeSelect(slot.time)}
                className={`p-3 rounded-lg text-sm font-medium transition-all ${
                  selectedTime === slot.time
                    ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-lg'
                    : !slot.available
                    ? 'text-gray-300 cursor-not-allowed bg-gray-50'
                    : 'text-gray-700 hover:bg-teal-50 hover:text-teal-600 border border-gray-200'
                }`}
              >
                {slot.time}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Selected info */}
      {selectedDate && selectedTime && (
        <div className="mt-6 p-4 bg-teal-50 rounded-lg border border-teal-200">
          <p className="text-sm font-medium text-teal-900">
            Selected: {selectedDate.toLocaleDateString('en-GB', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })} at {selectedTime}
          </p>
        </div>
      )}
    </div>
  )
}
