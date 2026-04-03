'use client'

import { useMemo } from 'react'
import type { Booking, Group } from '@/lib/types/database'
import { ROOMS, ROOM_COLORS } from '@/lib/utils/constants'
import { timeToMin, fmt12 } from '@/lib/utils/time'
import { GridEvent } from './grid-event'
import { GridCell } from './grid-cell'
import { NowLine } from './now-line'

interface TimeGridProps {
  date: string
  bookings: Booking[]
  groups: Group[]
  conflicts: Set<string>
  onCellClick: (room: string, time: string) => void
  onEventClick: (bookingId: string) => void
  onMoveBooking: (
    id: string,
    newRoom: string,
    newStartTime: string,
    newEndTime: string,
  ) => void
}

/** Grid range: 5 AM to 10 PM. */
const START_HOUR = 5
const END_HOUR = 22
const GRID_START_MIN = START_HOUR * 60 // 300
const TOTAL_HOURS = END_HOUR - START_HOUR // 17
const GRID_HEIGHT = TOTAL_HOURS * 60 // 1020px (1px per minute)

/** Generate the array of hours to render as row labels. */
const HOURS = Array.from({ length: TOTAL_HOURS }, (_, i) => START_HOUR + i)

/**
 * The main time x room grid for the Day View.
 * Rooms are columns; hours are rows. Events are positioned absolutely
 * within each room column based on their start/end times.
 */
export function TimeGrid({
  date,
  bookings,
  groups,
  conflicts,
  onCellClick,
  onEventClick,
}: TimeGridProps) {
  const groupMap = useMemo(() => {
    const map = new Map<string, Group>()
    for (const g of groups) {
      map.set(g.id, g)
    }
    return map
  }, [groups])

  // Bucket bookings by room
  const bookingsByRoom = useMemo(() => {
    const map = new Map<string, Booking[]>()
    for (const room of ROOMS) {
      map.set(room, [])
    }
    for (const b of bookings) {
      const list = map.get(b.room)
      if (list) {
        list.push(b)
      }
    }
    return map
  }, [bookings])

  return (
    <div className="overflow-x-auto" style={{ minWidth: 0 }}>
      {/* Sticky header row */}
      <div
        className="sticky top-0 z-20 grid border-b border-[#e8e4df] bg-[#faf8f5]"
        style={{
          gridTemplateColumns: '70px repeat(6, 1fr)',
          minWidth: '900px',
        }}
      >
        <div className="p-2 text-center text-xs font-medium text-[#8a8278]">
          Time
        </div>
        {ROOMS.map((room) => (
          <div
            key={room}
            className="flex items-center justify-center gap-1.5 border-l border-[#e8e4df] p-2 text-xs font-semibold text-[#5a544c]"
          >
            <span
              className="inline-block size-[8px] rounded-full"
              style={{ backgroundColor: ROOM_COLORS[room] ?? '#94a3b8' }}
            />
            {room}
          </div>
        ))}
      </div>

      {/* Grid body: time labels + room columns with events */}
      <div
        className="relative grid"
        style={{
          gridTemplateColumns: '70px repeat(6, 1fr)',
          minWidth: '900px',
          height: `${GRID_HEIGHT}px`,
        }}
      >
        {/* Time label column */}
        <div className="relative">
          {HOURS.map((hour) => (
            <div
              key={hour}
              className="absolute right-2 text-[10px] font-medium text-[#8a8278]"
              style={{
                top: `${(hour - START_HOUR) * 60}px`,
                transform: 'translateY(-6px)',
              }}
            >
              {fmt12(`${String(hour).padStart(2, '0')}:00`)}
            </div>
          ))}
        </div>

        {/* Room columns */}
        {ROOMS.map((room) => (
          <div
            key={room}
            className="relative border-l border-[#e8e4df]/60"
          >
            {/* Hour-row grid cells (for click targets and grid lines) */}
            {HOURS.map((hour) => (
              <GridCell
                key={hour}
                room={room}
                hour={hour}
                onClick={() =>
                  onCellClick(
                    room,
                    `${String(hour).padStart(2, '0')}:00:00`,
                  )
                }
              />
            ))}

            {/* Absolutely-positioned events */}
            {(bookingsByRoom.get(room) ?? []).map((booking) => {
              const startMin = timeToMin(booking.start_time)
              const endMin = timeToMin(booking.end_time)
              const topPx = startMin - GRID_START_MIN
              const heightPx = endMin - startMin

              // Skip events outside the grid range
              if (topPx + heightPx <= 0 || topPx >= GRID_HEIGHT) return null

              return (
                <GridEvent
                  key={booking.id}
                  booking={booking}
                  group={
                    booking.group_id
                      ? groupMap.get(booking.group_id) ?? null
                      : null
                  }
                  hasConflict={conflicts.has(booking.id)}
                  topPx={Math.max(topPx, 0)}
                  heightPx={Math.min(heightPx, GRID_HEIGHT - topPx)}
                  onClick={() => onEventClick(booking.id)}
                />
              )
            })}
          </div>
        ))}

        {/* Now-line overlay spanning all room columns */}
        <div
          className="pointer-events-none absolute inset-y-0"
          style={{ left: '70px', right: 0 }}
        >
          <NowLine startHour={START_HOUR} />
        </div>
      </div>
    </div>
  )
}
