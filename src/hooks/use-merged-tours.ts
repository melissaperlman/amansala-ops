'use client'

import { useMemo } from 'react'
import type { Booking, Group } from '@/lib/types/database'

export interface MergedTour {
  key: string
  title: string
  date: string
  start_time: string
  end_time: string
  category: 'tours' | 'soul'
  bookings: Booking[]
  groupIds: string[]
  isOptional: boolean
  price: string
}

/**
 * Rounds a time string (HH:MM:SS) down to the nearest 30-minute boundary.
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
 * Pure computation hook that merges tour and soul-service bookings by
 * rounded 30-min start time and normalized title. Returns an array of
 * MergedTour objects with all contributing bookings and group IDs.
 */
export function useMergedTours(
  bookings: Booking[],
  _groups: Group[],
): MergedTour[] {
  return useMemo(() => {
    const tourBookings = bookings.filter(
      (b) => b.category === 'tours' || b.category === 'soul',
    )

    const mergeMap = new Map<string, MergedTour>()

    for (const booking of tourBookings) {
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
        // If any booking is not optional, the merged result is not optional
        if (!booking.is_optional) {
          existing.isOptional = false
        }
        // Prefer non-empty price
        if (!existing.price && booking.price) {
          existing.price = booking.price
        }
      } else {
        mergeMap.set(key, {
          key,
          title: booking.title,
          date: booking.date,
          start_time: booking.start_time,
          end_time: booking.end_time,
          category: booking.category as 'tours' | 'soul',
          bookings: [booking],
          groupIds: booking.group_id ? [booking.group_id] : [],
          isOptional: booking.is_optional,
          price: booking.price,
        })
      }
    }

    return Array.from(mergeMap.values()).sort((a, b) => {
      const dateCmp = a.date.localeCompare(b.date)
      return dateCmp !== 0 ? dateCmp : a.start_time.localeCompare(b.start_time)
    })
  }, [bookings, _groups])
}
