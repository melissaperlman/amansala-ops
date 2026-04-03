'use client'

import type { Booking, Group } from '@/lib/types/database'
import { fmt12, dur } from '@/lib/utils/time'
import { cn } from '@/lib/utils'
import { RoomTag } from './room-tag'
import { TeacherChip } from './teacher-chip'
import { GroupTag } from './group-tag'
import { ConflictBadge } from './conflict-badge'
import { Pencil } from 'lucide-react'

interface BookingCardProps {
  booking: Booking
  group?: Group | null
  onEdit: (id: string) => void
  showGroupTag?: boolean
  hasConflict?: boolean
}

/**
 * Main booking card with two-column layout:
 * - Left (150px): time range, duration, room tag, conflict/requested status
 * - Right (1fr): title + subtitle, teacher, pax, notes, edit button
 */
export function BookingCard({
  booking,
  group,
  onEdit,
  showGroupTag = true,
  hasConflict = false,
}: BookingCardProps) {
  const duration = dur(booking.start_time, booking.end_time)
  const isConflict = hasConflict || booking.status === 'conflict'
  const isRequested = booking.status === 'requested'

  return (
    <div
      className={cn(
        'group/card grid rounded-xl border bg-white transition-shadow hover:shadow-md',
        isConflict
          ? 'border-[#e8703a]/40 shadow-[inset_3px_0_0_#e8703a]'
          : 'border-[#e8e4df]'
      )}
      style={{ gridTemplateColumns: '150px 1fr' }}
    >
      {/* Left column */}
      <div className="flex flex-col gap-1.5 border-r border-[#e8e4df] p-3">
        <span className="text-sm font-semibold text-[#1a1a1a]">
          {fmt12(booking.start_time)}
        </span>
        <span className="text-sm text-[#1a1a1a]">
          {fmt12(booking.end_time)}
        </span>
        {duration && (
          <span className="text-[11px] text-[#8a8278]">{duration}</span>
        )}
        <div className="mt-1">
          <RoomTag room={booking.room} size="sm" />
        </div>
        {isConflict && (
          <div className="mt-1">
            <ConflictBadge />
          </div>
        )}
        {isRequested && !isConflict && (
          <span className="mt-1 inline-flex h-5 w-fit items-center rounded-full bg-amber-50 px-2 text-[11px] font-medium text-amber-700">
            Requested
          </span>
        )}
      </div>

      {/* Right column */}
      <div className="flex flex-col gap-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-[#1a1a1a]">
              {booking.title}
            </span>
            {booking.subtitle && (
              <span className="text-xs text-[#8a8278]">{booking.subtitle}</span>
            )}
          </div>
          <button
            onClick={() => onEdit(booking.id)}
            className="shrink-0 rounded-lg p-1.5 text-[#8a8278] opacity-0 transition-opacity hover:bg-[#f5f3f0] group-hover/card:opacity-100"
            aria-label="Edit booking"
          >
            <Pencil className="size-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {booking.teacher && <TeacherChip name={booking.teacher} />}
          {showGroupTag && <GroupTag group={group ?? null} />}
        </div>

        {booking.pax > 0 && (
          <span className="text-[11px] text-[#8a8278]">
            {booking.pax} pax
          </span>
        )}

        {booking.notes && (
          <p className="text-xs leading-relaxed text-[#8a8278]">
            {booking.notes}
          </p>
        )}

        {booking.is_optional && booking.price && (
          <span className="text-[11px] font-medium text-amber-700">
            Add-on: {booking.price}
          </span>
        )}
      </div>
    </div>
  )
}
