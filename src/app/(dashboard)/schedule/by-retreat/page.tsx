'use client'

import { useMemo, useState } from 'react'
import { useBookings } from '@/hooks/use-bookings'
import { useGroups } from '@/hooks/use-groups'
import { useFilters } from '@/providers/filter-provider'
import type { Booking, BookingCategory } from '@/lib/types/database'
import { CATEGORIES, ROOMS } from '@/lib/utils/constants'
import {
  cmpTime,
  fmt12,
  formatDate,
  formatDayShort,
  timeToMin,
} from '@/lib/utils/time'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Timeline constants
// ---------------------------------------------------------------------------

const TIMELINE_START = 360 // 6:00 AM in minutes
const TIMELINE_END = 1320 // 10:00 PM in minutes
const TIMELINE_SPAN = TIMELINE_END - TIMELINE_START // 960 minutes

const HOUR_MARKS = Array.from({ length: 17 }, (_, i) => TIMELINE_START + i * 60) // 6AM to 10PM

// ---------------------------------------------------------------------------
// By Retreat Timeline Page
// ---------------------------------------------------------------------------

export default function ByRetreatPage() {
  const { group: filterGroupId, setGroup } = useFilters()
  const { groups, loading: loadingGroups } = useGroups()

  const activeGroup = groups.find((g) => g.id === filterGroupId) ?? groups[0] ?? null
  const activeGroupId = activeGroup?.id ?? null

  const { bookings, loading: loadingBookings } = useBookings(
    activeGroupId ? { groupId: activeGroupId } : {},
  )

  const loading = loadingBookings || loadingGroups

  /** Unique sorted dates from bookings. */
  const dates = useMemo(() => {
    const set = new Set(bookings.map((b) => b.date))
    return Array.from(set).sort()
  }, [bookings])

  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const activeDate = selectedDate ?? dates[0] ?? null

  /** Bookings for the active day. */
  const dayBookings = useMemo(
    () => bookings.filter((b) => b.date === activeDate),
    [bookings, activeDate],
  )

  /** Bookings grouped by room. */
  const roomBookings = useMemo(() => {
    const map = new Map<string, Booking[]>()

    // Seed with known rooms
    for (const room of ROOMS) {
      map.set(room, [])
    }

    for (const b of dayBookings) {
      const room = b.room || 'Unassigned'
      const list = map.get(room) ?? []
      list.push(b)
      map.set(room, list)
    }

    // Remove empty rooms
    for (const [room, list] of map) {
      if (list.length === 0) map.delete(room)
    }

    return map
  }, [dayBookings])

  /** Check for overlapping bookings (conflicts) within each room. */
  const conflictIds = useMemo(() => {
    const ids = new Set<string>()

    for (const [, list] of roomBookings) {
      const sorted = [...list].sort((a, b) => cmpTime(a.start_time, b.start_time))
      for (let i = 0; i < sorted.length; i++) {
        for (let j = i + 1; j < sorted.length; j++) {
          const aEnd = timeToMin(sorted[i].end_time)
          const bStart = timeToMin(sorted[j].start_time)
          if (bStart < aEnd) {
            ids.add(sorted[i].id)
            ids.add(sorted[j].id)
          }
        }
      }
    }

    return ids
  }, [roomBookings])

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48 rounded-lg" />
        <div className="flex gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-20 rounded-full" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page title */}
      <div>
        <h1 className="font-heading text-xl font-semibold text-[#1a1a1a]">
          By Retreat
        </h1>
        <p className="mt-1 text-sm text-[#9a9490]">
          Room timeline view for a selected group.
        </p>
      </div>

      {/* Group selector */}
      <div className="flex flex-wrap gap-2">
        {groups.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setGroup(g.id)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
              g.id === activeGroupId
                ? 'text-white shadow-sm'
                : 'bg-[#f5f0eb] text-[#5a4a3a] hover:bg-[#e8e4df]',
            )}
            style={
              g.id === activeGroupId
                ? { backgroundColor: g.color }
                : undefined
            }
          >
            <span
              className={cn(
                'inline-block size-2 rounded-full',
                g.id === activeGroupId ? 'bg-white/60' : '',
              )}
              style={
                g.id !== activeGroupId
                  ? { backgroundColor: g.color }
                  : undefined
              }
            />
            {g.short_name || g.label}
          </button>
        ))}
      </div>

      {/* Day navigation pills */}
      {dates.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {dates.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDate(d)}
              className={cn(
                'rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                d === activeDate
                  ? 'bg-[#1a1a1a] text-white shadow-sm'
                  : 'bg-[#f5f0eb] text-[#5a4a3a] hover:bg-[#e8e4df]',
              )}
            >
              {formatDayShort(d)}
            </button>
          ))}
        </div>
      )}

      {/* Day header */}
      {activeDate && (
        <h2 className="text-lg font-semibold text-[#1a1a1a]">
          {formatDate(activeDate)}
        </h2>
      )}

      {/* Empty states */}
      {groups.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <span className="text-5xl">&#127796;</span>
          <h2 className="mt-4 text-lg font-semibold text-[#1a1a1a]">No groups</h2>
          <p className="mt-1 text-sm text-[#9a9490]">Create a group to view its timeline.</p>
        </div>
      )}

      {groups.length > 0 && dayBookings.length === 0 && activeDate && (
        <p className="py-12 text-center text-sm text-[#9a9490]">
          No bookings for this day.
        </p>
      )}

      {groups.length > 0 && !activeDate && dates.length === 0 && (
        <p className="py-12 text-center text-sm text-[#9a9490]">
          No bookings for this group.
        </p>
      )}

      {/* Timeline */}
      {dayBookings.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-[#e8e4df] bg-white shadow-sm">
          {/* Hour marks header */}
          <div className="relative h-8 border-b border-[#e8e4df] bg-[#faf8f6]">
            <div className="ml-28 mr-4">
              <div className="relative h-full">
                {HOUR_MARKS.map((min) => {
                  const leftPct = ((min - TIMELINE_START) / TIMELINE_SPAN) * 100
                  const hour = Math.floor(min / 60)
                  const ampm = hour >= 12 ? 'PM' : 'AM'
                  const h12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour
                  return (
                    <span
                      key={min}
                      className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-[10px] font-medium text-[#9a9490]"
                      style={{ left: `${leftPct}%` }}
                    >
                      {h12}{ampm}
                    </span>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Room rows */}
          {Array.from(roomBookings.entries()).map(([room, bookingList]) => (
            <div key={room} className="flex border-b border-[#f0ebe5] last:border-0">
              {/* Room label */}
              <div className="flex w-28 shrink-0 items-center border-r border-[#f0ebe5] px-3 py-4">
                <span className="text-xs font-semibold text-[#5a4a3a]">{room}</span>
              </div>

              {/* Timeline area */}
              <div className="relative mr-4 min-h-14 flex-1 py-2">
                {/* Vertical hour guides */}
                {HOUR_MARKS.map((min) => {
                  const leftPct = ((min - TIMELINE_START) / TIMELINE_SPAN) * 100
                  return (
                    <span
                      key={min}
                      className="absolute top-0 h-full w-px bg-[#f0ebe5]"
                      style={{ left: `${leftPct}%` }}
                    />
                  )
                })}

                {/* Booking blocks */}
                {bookingList.map((b) => {
                  const startMin = timeToMin(b.start_time)
                  const endMin = timeToMin(b.end_time)
                  const durationMin = endMin - startMin

                  const leftPct = ((startMin - TIMELINE_START) / TIMELINE_SPAN) * 100
                  const widthPct = (durationMin / TIMELINE_SPAN) * 100

                  const cat = CATEGORIES[b.category as BookingCategory]
                  const isConflict = conflictIds.has(b.id)

                  return (
                    <div
                      key={b.id}
                      className={cn(
                        'absolute top-1 bottom-1 flex flex-col justify-center overflow-hidden rounded-md px-2 text-[10px] leading-tight',
                        isConflict && 'ring-2 ring-orange-400',
                      )}
                      style={{
                        left: `${Math.max(0, leftPct)}%`,
                        width: `${Math.min(widthPct, 100 - leftPct)}%`,
                        backgroundColor: `${cat?.color ?? '#94a3b8'}20`,
                        borderLeft: `3px solid ${cat?.color ?? '#94a3b8'}`,
                      }}
                      title={`${b.title} (${fmt12(b.start_time)} - ${fmt12(b.end_time)})`}
                    >
                      <span
                        className="truncate font-semibold"
                        style={{ color: cat?.color ?? '#334155' }}
                      >
                        {b.title}
                      </span>
                      <span className="truncate text-[#9a9490]">
                        {fmt12(b.start_time)} - {fmt12(b.end_time)}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Legend */}
      {dayBookings.length > 0 && (
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-xs font-medium text-[#9a9490]">Legend:</span>
          {(Object.keys(CATEGORIES) as BookingCategory[]).map((cat) => {
            const meta = CATEGORIES[cat]
            return (
              <span key={cat} className="inline-flex items-center gap-1.5 text-xs">
                <span
                  className="inline-block size-3 rounded-sm"
                  style={{
                    backgroundColor: `${meta.color}30`,
                    borderLeft: `3px solid ${meta.color}`,
                  }}
                />
                <span className="text-[#5a4a3a]">{meta.label}</span>
              </span>
            )
          })}
          <span className="inline-flex items-center gap-1.5 text-xs">
            <span className="inline-block size-3 rounded-sm bg-[#fff7ed] ring-2 ring-orange-400" />
            <span className="text-[#5a4a3a]">Conflict</span>
          </span>
        </div>
      )}
    </div>
  )
}
