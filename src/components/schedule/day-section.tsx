'use client'

import type { Booking, Group } from '@/lib/types/database'
import { formatDate } from '@/lib/utils/time'
import { cmpTime } from '@/lib/utils/time'
import { BookingCard } from './booking-card'
import { Plus } from 'lucide-react'

interface DaySectionProps {
  date: string
  bookings: Booking[]
  groups: Group[]
  category: string | null
  onEditBooking: (id: string) => void
  onAddBooking: (date: string) => void
}

/**
 * Day grouping wrapper. Renders a heading, booking cards, and an add button.
 */
export function DaySection({
  date,
  bookings,
  groups,
  category,
  onEditBooking,
  onAddBooking,
}: DaySectionProps) {
  const sorted = [...bookings].sort((a, b) => cmpTime(a.start_time, b.start_time))
  const groupMap = new Map(groups.map((g) => [g.id, g]))

  return (
    <section className="flex flex-col gap-3">
      {/* Day heading */}
      <div className="flex items-baseline gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8a8278]">
          {formatDate(date)}
        </h3>
        <span className="text-[11px] text-[#b0a99e]">
          {sorted.length} {sorted.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {/* Booking cards or empty state */}
      {sorted.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#d6d0c8] px-4 py-6 text-center text-sm text-[#8a8278]">
          Nothing scheduled for this selection.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {sorted.map((booking) => {
            const group = booking.group_id ? groupMap.get(booking.group_id) ?? null : null
            return (
              <BookingCard
                key={booking.id}
                booking={booking}
                group={group}
                onEdit={onEditBooking}
                showGroupTag={!category || category === 'classes'}
              />
            )
          })}
        </div>
      )}

      {/* Add item button */}
      <button
        onClick={() => onAddBooking(date)}
        className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#d6d0c8] px-4 py-2.5 text-sm text-[#8a8278] transition-colors hover:border-[#b0a99e] hover:bg-[#faf8f6] hover:text-[#5a5349]"
      >
        <Plus className="size-4" />
        Add Item
      </button>
    </section>
  )
}
