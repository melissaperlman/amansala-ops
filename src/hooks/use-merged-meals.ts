'use client'

import { useMemo } from 'react'
import type { Booking, Group } from '@/lib/types/database'

export interface MergedMeal {
  key: string
  title: string
  date: string
  start_time: string
  end_time: string
  location: string
  bookings: Booking[]
  groupIds: string[]
}

/**
 * Rounds a time string (HH:MM:SS) down to the nearest 30-minute boundary.
 * e.g. "09:15:00" -> "09:00", "09:45:00" -> "09:30"
 */
function roundTo30Min(time: string): string {
  const [h, m] = time.split(':').map(Number)
  const roundedMin = m < 30 ? '00' : '30'
  return `${String(h).padStart(2, '0')}:${roundedMin}`
}

function normalizeTitle(title: string): string {
  return title.toLowerCase().trim()
}

/**
 * Pure computation hook that merges meal bookings by rounded 30-min
 * start time and normalized title. Returns an array of MergedMeal objects
 * with all contributing bookings and their group IDs.
 */
export function useMergedMeals(
  bookings: Booking[],
  _groups: Group[],
): MergedMeal[] {
  return useMemo(() => {
    const mealBookings = bookings.filter((b) => b.category === 'meals')

    const mergeMap = new Map<string, MergedMeal>()

    for (const booking of mealBookings) {
      const roundedTime = roundTo30Min(booking.start_time)
      const normTitle = normalizeTitle(booking.title)
      const key = `${booking.date}|${roundedTime}|${normTitle}`

      const existing = mergeMap.get(key)

      if (existing) {
        existing.bookings.push(booking)
        if (booking.group_id && !existing.groupIds.includes(booking.group_id)) {
          existing.groupIds.push(booking.group_id)
        }
        // Use the latest end_time
        if (booking.end_time > existing.end_time) {
          existing.end_time = booking.end_time
        }
        // Prefer non-empty location
        if (!existing.location && booking.location) {
          existing.location = booking.location
        }
      } else {
        mergeMap.set(key, {
          key,
          title: booking.title,
          date: booking.date,
          start_time: booking.start_time,
          end_time: booking.end_time,
          location: booking.location,
          bookings: [booking],
          groupIds: booking.group_id ? [booking.group_id] : [],
        })
      }
    }

    return Array.from(mergeMap.values()).sort((a, b) => {
      const dateCmp = a.date.localeCompare(b.date)
      return dateCmp !== 0 ? dateCmp : a.start_time.localeCompare(b.start_time)
    })
  }, [bookings, _groups])
}
