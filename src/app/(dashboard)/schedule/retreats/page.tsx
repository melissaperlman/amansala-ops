'use client'

import { useMemo, useState } from 'react'
import { useBookings } from '@/hooks/use-bookings'
import { useGroups } from '@/hooks/use-groups'
import type { Booking, BookingCategory, Group } from '@/lib/types/database'
import { CATEGORIES } from '@/lib/utils/constants'
import {
  formatDate,
  formatDayShort,
  formatTimeRange,
  cmpTime,
} from '@/lib/utils/time'
import { getRoomColor, getRoomTextColor } from '@/lib/utils/colors'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// RetreatCard
// ---------------------------------------------------------------------------

interface RetreatCardProps {
  group: Group
  bookings: Booking[]
  muted?: boolean
}

function RetreatCard({ group, bookings, muted = false }: RetreatCardProps) {
  const [expanded, setExpanded] = useState(false)

  /** Activity counts by category. */
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const b of bookings) {
      counts[b.category] = (counts[b.category] ?? 0) + 1
    }
    return counts
  }, [bookings])

  /** Bookings grouped by date, sorted. */
  const dayGroups = useMemo(() => {
    const map = new Map<string, Booking[]>()
    for (const b of bookings) {
      const list = map.get(b.date) ?? []
      list.push(b)
      map.set(b.date, list)
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, items]) => ({
        date,
        bookings: items.sort((a, b) => cmpTime(a.start_time, b.start_time)),
      }))
  }, [bookings])

  const dateRange = group.arrival_date && group.departure_date
    ? `${formatDayShort(group.arrival_date)} - ${formatDayShort(group.departure_date)}`
    : 'No dates set'

  return (
    <div
      className={cn(
        'rounded-xl border bg-white shadow-sm transition-shadow hover:shadow-md',
        muted
          ? 'border-[#e8e4df]/60 opacity-60'
          : 'border-[#e8e4df]',
      )}
    >
      {/* Card header */}
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <span
            className="inline-block size-3.5 rounded-full"
            style={{ backgroundColor: group.color }}
          />
          <div>
            <h3
              className="text-base font-bold"
              style={{ color: muted ? '#9a9490' : group.color }}
            >
              {group.label}
            </h3>
            <p className="mt-0.5 text-xs text-[#9a9490]">
              {group.pax} pax &middot; {dateRange}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Category counts */}
          <div className="flex items-center gap-2">
            {(Object.keys(CATEGORIES) as BookingCategory[]).map((cat) => {
              const count = categoryCounts[cat] ?? 0
              if (count === 0) return null
              const meta = CATEGORIES[cat]
              return (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: `${meta.color}18`,
                    color: meta.color,
                  }}
                >
                  {meta.icon} {count}
                </span>
              )
            })}
          </div>

          {/* Expand button */}
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className={cn(
              'flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
              expanded
                ? 'bg-[#e8e4df] text-[#1a1a1a]'
                : 'bg-[#f5f0eb] text-[#5a4a3a] hover:bg-[#e8e4df]',
            )}
          >
            {expanded ? 'Collapse' : 'Expand'}
            <span
              className={cn(
                'inline-block transition-transform',
                expanded && 'rotate-180',
              )}
            >
              &#9662;
            </span>
          </button>
        </div>
      </div>

      {/* Expanded day-by-day schedule */}
      {expanded && (
        <div className="border-t border-[#e8e4df] bg-[#faf8f6] px-4 pb-4 pt-3">
          {dayGroups.length === 0 && (
            <p className="py-4 text-center text-sm text-[#9a9490]">
              No bookings for this group.
            </p>
          )}
          {dayGroups.map(({ date, bookings: dayBookings }) => (
            <div key={date} className="mt-3 first:mt-0">
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#9a9490]">
                {formatDate(date)}
              </h4>
              <div className="space-y-1">
                {dayBookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center gap-3 rounded-lg bg-white px-3 py-1.5 text-sm"
                  >
                    <span className="w-32 shrink-0 text-xs font-medium text-[#5a4a3a]">
                      {formatTimeRange(b.start_time, b.end_time)}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium text-[#1a1a1a]">
                      {b.title}
                    </span>
                    {b.room && (
                      <span
                        className="inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium"
                        style={{
                          backgroundColor: getRoomColor(b.room),
                          color: getRoomTextColor(b.room),
                        }}
                      >
                        {b.room}
                      </span>
                    )}
                    {b.teacher && (
                      <span className="shrink-0 text-xs text-[#9a9490]">
                        {b.teacher}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// All Retreats Page
// ---------------------------------------------------------------------------

export default function RetreatsPage() {
  const { bookings, loading: loadingBookings } = useBookings()
  const { groups, archivedGroups, loading: loadingGroups } = useGroups({
    includeArchived: false,
  })

  const loading = loadingBookings || loadingGroups

  /** Map group IDs to their bookings. Shared bookings (null group_id) are included for all groups. */
  const bookingsByGroup = useMemo(() => {
    const map = new Map<string, Booking[]>()

    // Initialize for all active + archived
    for (const g of [...groups, ...archivedGroups]) {
      map.set(g.id, [])
    }

    for (const b of bookings) {
      if (b.group_id) {
        const list = map.get(b.group_id)
        if (list) list.push(b)
      } else {
        // Shared booking -- assign to all groups
        for (const [, list] of map) {
          list.push(b)
        }
      }
    }

    return map
  }, [bookings, groups, archivedGroups])

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48 rounded-lg" />
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-xl font-semibold text-[#1a1a1a]">
          All Retreats
        </h1>
        <p className="mt-1 text-sm text-[#9a9490]">
          Overview of all groups with day-by-day schedules.
        </p>
      </div>

      {groups.length === 0 && archivedGroups.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <span className="text-5xl">&#127796;</span>
          <h2 className="mt-4 text-lg font-semibold text-[#1a1a1a]">
            No retreats yet
          </h2>
          <p className="mt-1 text-sm text-[#9a9490]">
            Create a group to see retreats here.
          </p>
        </div>
      )}

      {/* Active groups */}
      <div className="space-y-4">
        {groups.map((g) => (
          <RetreatCard
            key={g.id}
            group={g}
            bookings={bookingsByGroup.get(g.id) ?? []}
          />
        ))}
      </div>

      {/* Archived groups */}
      {archivedGroups.length > 0 && (
        <div className="mt-8 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[#9a9490]">
            Archived
          </h2>
          {archivedGroups.map((g) => (
            <RetreatCard
              key={g.id}
              group={g}
              bookings={bookingsByGroup.get(g.id) ?? []}
              muted
            />
          ))}
        </div>
      )}
    </div>
  )
}
