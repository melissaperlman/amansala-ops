'use client'

import { useMemo } from 'react'
import { useFilters } from '@/providers/filter-provider'
import { ROOMS, ROOM_COLORS, ROOM_TEXT_COLORS } from '@/lib/utils/constants'
import { cn } from '@/lib/utils'

/** Generate an array of ISO date strings centered around today. */
function generateDateRange(daysBack = 7, daysForward = 7): string[] {
  const dates: string[] = []
  const today = new Date()
  for (let i = -daysBack; i <= daysForward; i++) {
    const d = new Date(today)
    d.setDate(today.getDate() + i)
    dates.push(d.toISOString().slice(0, 10))
  }
  return dates
}

/** Format "2026-04-03" into a short label like "Thu 3". */
function formatDayLabel(iso: string): string {
  const d = new Date(iso + 'T12:00:00') // noon to avoid timezone shifts
  const dayName = d.toLocaleDateString('en-US', { weekday: 'short' })
  const dayNum = d.getDate()
  return `${dayName} ${dayNum}`
}

/** Check if a date string is today. */
function isToday(iso: string): boolean {
  return iso === new Date().toISOString().slice(0, 10)
}

const ROOM_OPTIONS = ['All', ...ROOMS] as const

export function FilterBar() {
  const { day: activeDay, setDay, room: activeRoom, setRoom } = useFilters()

  const dates = useMemo(() => generateDateRange(), [])

  return (
    <div className="flex flex-col gap-2 border-b border-[#e8e4df] bg-white px-8 py-2">
      {/* Day pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto">
        <span className="mr-1 shrink-0 text-xs font-medium text-[#9a9490]">Day</span>
        <button
          onClick={() => setDay(null)}
          className={cn(
            'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-all',
            activeDay === null
              ? 'border-[#1a1a1a] bg-[#1a1a1a] text-white'
              : 'border-[#e8e4df] bg-white text-[#6b6560] hover:border-[#c5c0ba]',
          )}
        >
          All
        </button>
        {dates.map((date) => {
          const active = activeDay === date
          const today = isToday(date)

          return (
            <button
              key={date}
              onClick={() => setDay(active ? null : date)}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-all',
                active
                  ? 'border-[#1a1a1a] bg-[#1a1a1a] text-white'
                  : today
                    ? 'border-[#4a8c5c] bg-[#4a8c5c]/10 text-[#4a8c5c] hover:bg-[#4a8c5c]/20'
                    : 'border-[#e8e4df] bg-white text-[#6b6560] hover:border-[#c5c0ba]',
              )}
            >
              {formatDayLabel(date)}
            </button>
          )
        })}
      </div>

      {/* Room pills */}
      <div className="flex items-center gap-1.5">
        <span className="mr-1 shrink-0 text-xs font-medium text-[#9a9490]">Room</span>
        {ROOM_OPTIONS.map((room) => {
          const isAll = room === 'All'
          const active = isAll ? activeRoom === null : activeRoom === room
          const bgColor = !isAll ? ROOM_COLORS[room] : undefined
          const textColor = !isAll ? ROOM_TEXT_COLORS[room] : undefined

          return (
            <button
              key={room}
              onClick={() => setRoom(isAll ? null : active ? null : room)}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-all',
                active && isAll && 'border-[#1a1a1a] bg-[#1a1a1a] text-white',
                active && !isAll && 'border-transparent shadow-sm',
                !active && 'border-[#e8e4df] bg-white text-[#6b6560] hover:border-[#c5c0ba]',
              )}
              style={
                active && !isAll
                  ? { backgroundColor: bgColor, color: textColor }
                  : undefined
              }
            >
              {room}
            </button>
          )
        })}
      </div>
    </div>
  )
}
