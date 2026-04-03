'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useBookings } from '@/hooks/use-bookings'
import { useGroups } from '@/hooks/use-groups'
import { useSupabase } from '@/providers/supabase-provider'
import type { Booking, BookingCategory, Group } from '@/lib/types/database'
import { CATEGORIES } from '@/lib/utils/constants'
import {
  formatDate,
  formatTimeRange,
  cmpTime,
} from '@/lib/utils/time'
import { RoomTag } from '@/components/schedule/room-tag'
import { BookingModal } from '@/components/schedule/booking-modal'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// RetreatCard
// ---------------------------------------------------------------------------

interface RetreatCardProps {
  group: Group
  bookings: Booking[]
  transportCount: number
  muted?: boolean
  onEdit: (id: string) => void
}

function RetreatCard({ group, bookings, transportCount, muted = false, onEdit }: RetreatCardProps) {
  const [expanded, setExpanded] = useState(true)

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const b of bookings) {
      counts[b.category] = (counts[b.category] ?? 0) + 1
    }
    return counts
  }, [bookings])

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
    ? `${formatDate(group.arrival_date)} → ${formatDate(group.departure_date)}`
    : null

  return (
    <div
      className={cn(
        'rounded-xl border bg-white shadow-sm transition-shadow hover:shadow-md',
        muted
          ? 'border-[#e8e4df]/60 opacity-60'
          : 'border-[#e8e4df]',
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4 p-4 pb-0">
        <div className="flex items-start gap-3">
          <span
            className="mt-1.5 inline-block size-3 rounded-full shrink-0"
            style={{ backgroundColor: group.color }}
          />
          <div>
            <h3 className="text-base font-bold text-[#1a1a1a]">
              {group.label}
            </h3>
            {dateRange && (
              <p className="mt-0.5 text-xs text-[#9a9490]">
                {dateRange}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center rounded-full border border-[#d4d0cc] px-2.5 py-0.5 text-xs font-medium text-[#5a4a3a]">
            {group.pax} guests
          </span>
          {!group.is_archived && (
            <span className="inline-flex items-center rounded-full border border-green-300 bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
              Active
            </span>
          )}
          <Link
            href={`/schedule?group=${group.id}`}
            className="inline-flex items-center gap-1 rounded-full border border-[#d4d0cc] px-2.5 py-1 text-xs font-medium text-[#5a4a3a] hover:bg-[#f5f0eb] transition-colors"
          >
            📋 Schedule
          </Link>
          <Link
            href={`/transport?group=${group.id}`}
            className="inline-flex items-center gap-1 rounded-full border border-[#d4d0cc] px-2.5 py-1 text-xs font-medium text-[#5a4a3a] hover:bg-[#f5f0eb] transition-colors"
          >
            🚐 Transport
          </Link>
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className={cn(
              'flex items-center justify-center size-7 rounded-full text-sm transition-colors',
              expanded
                ? 'bg-[#e8e4df] text-[#1a1a1a]'
                : 'text-[#9a9490] hover:bg-[#f5f0eb]',
            )}
          >
            <span
              className={cn(
                'inline-block transition-transform',
                expanded ? 'rotate-90' : '',
              )}
            >
              ›
            </span>
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="flex items-center gap-3 px-4 py-2.5">
        {(Object.keys(CATEGORIES) as BookingCategory[]).map((cat) => {
          const count = categoryCounts[cat] ?? 0
          const meta = CATEGORIES[cat]
          return (
            <span
              key={cat}
              className={cn(
                'inline-flex items-center gap-1 text-sm font-medium',
                count > 0 ? '' : 'opacity-40',
              )}
              style={{ color: count > 0 ? meta.color : '#9a9490' }}
            >
              {meta.icon} {count} {meta.label.toLowerCase()}
            </span>
          )
        })}
        <span
          className={cn(
            'inline-flex items-center gap-1 text-sm font-medium',
            transportCount > 0 ? 'text-[#5a4a3a]' : 'text-[#9a9490] opacity-40',
          )}
        >
          🚐 {transportCount} transport
        </span>
      </div>

      {/* Action buttons row */}
      <div className="flex items-center gap-2 px-4 pb-4 flex-wrap">
        <Link
          href={`/schedule?group=${group.id}`}
          className="inline-flex items-center gap-1 rounded-full border border-[#d4d0cc] px-3 py-1 text-xs font-medium text-[#5a4a3a] hover:bg-[#f5f0eb] transition-colors"
        >
          📋 View Schedule
        </Link>
        <Link
          href={`/transport?group=${group.id}`}
          className="inline-flex items-center gap-1 rounded-full border border-[#d4d0cc] px-3 py-1 text-xs font-medium text-[#5a4a3a] hover:bg-[#f5f0eb] transition-colors"
        >
          🚐 View Transport
        </Link>
        <Link
          href={`/meals?group=${group.id}`}
          className="inline-flex items-center gap-1 rounded-full border border-[#d4d0cc] px-3 py-1 text-xs font-medium text-[#5a4a3a] hover:bg-[#f5f0eb] transition-colors"
        >
          🍽 View Meals
        </Link>
        <Link
          href={`/schedule/day-view?group=${group.id}`}
          className="inline-flex items-center gap-1 rounded-full border border-[#d4d0cc] px-3 py-1 text-xs font-medium text-[#5a4a3a] hover:bg-[#f5f0eb] transition-colors"
        >
          🗺 Day View
        </Link>
        <Link
          href={`/schedule/retreats?signup=${group.id}`}
          className="inline-flex items-center gap-1 rounded-full border border-rose-300 px-3 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
        >
          📝 Sign-Up Sheet
        </Link>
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
            <div key={date} className="mt-4 first:mt-0">
              <h4 className="mb-2 border-b border-[#e8e4df] pb-1 text-sm font-semibold text-[#5a4a3a]">
                {formatDate(date)}
              </h4>
              <div className="space-y-1">
                {dayBookings.map((b) => {
                  const catMeta = CATEGORIES[b.category as BookingCategory]
                  return (
                    <div
                      key={b.id}
                      className="flex items-center gap-3 rounded-lg bg-white px-3 py-2 text-sm"
                    >
                      {catMeta && (
                        <span className="shrink-0 text-base">
                          {catMeta.icon}
                        </span>
                      )}
                      <span className="w-40 shrink-0 text-xs font-medium text-[#5a4a3a]">
                        {formatTimeRange(b.start_time, b.end_time)}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium text-[#1a1a1a]">
                        {b.title}
                        {b.teacher && (
                          <span className="ml-1 font-normal text-[#9a9490]">
                            w/ {b.teacher}
                          </span>
                        )}
                      </span>
                      {b.room && <RoomTag room={b.room} />}
                      <span className="shrink-0 text-xs text-[#9a9490]">
                        {b.pax} pax
                      </span>
                      <button
                        type="button"
                        onClick={() => handleEdit(b.id)}
                        className="shrink-0 text-[#c8c3bc] hover:text-[#5a4a3a] transition-colors"
                      >
                        ↗
                      </button>
                    </div>
                  )
                })}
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
  const supabase = useSupabase()
  const { bookings, loading: loadingBookings, createBooking, updateBooking, deleteBooking } = useBookings()
  const { groups, archivedGroups, loading: loadingGroups, createGroup } = useGroups({
    includeArchived: false,
  })

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const handleEdit = useCallback((id: string) => {
    setEditingId(id)
    setModalOpen(true)
  }, [])

  const handleCloseModal = useCallback(() => {
    setModalOpen(false)
    setEditingId(null)
  }, [])

  const handleSave = useCallback(
    async (data: Partial<Booking> & { apply_room_to_all?: boolean }) => {
      const { apply_room_to_all, ...bookingData } = data
      if (bookingData.id) {
        const { id, ...rest } = bookingData
        await updateBooking(id, rest)
      } else {
        await createBooking(bookingData as Omit<Booking, 'id' | 'version' | 'updated_at'>)
      }
      handleCloseModal()
    },
    [createBooking, updateBooking, handleCloseModal],
  )

  const handleDelete = useCallback(
    async (id: string) => {
      await deleteBooking(id)
      handleCloseModal()
    },
    [deleteBooking, handleCloseModal],
  )

  const handleCreateGroup = useCallback(
    async (data: { label: string; short_name: string; slug: string; color: string; pax: number; arrival_date: string; departure_date: string }) => {
      await createGroup({
        label: data.label,
        short_name: data.short_name,
        slug: data.slug,
        color: data.color,
        pax: data.pax,
        arrival_date: data.arrival_date || null,
        departure_date: data.departure_date || null,
        is_archived: false,
      })
    },
    [createGroup],
  )

  // Fetch transport counts per group in a single query
  const [transportCounts, setTransportCounts] = useState<Record<string, number>>({})

  const fetchTransportCounts = useCallback(async () => {
    const { data } = await supabase
      .from('transport_arrivals')
      .select('group_id')

    if (data) {
      const counts: Record<string, number> = {}
      for (const row of data) {
        if (row.group_id) {
          counts[row.group_id] = (counts[row.group_id] ?? 0) + 1
        }
      }
      setTransportCounts(counts)
    }
  }, [supabase])

  useEffect(() => {
    fetchTransportCounts()
  }, [fetchTransportCounts])

  const loading = loadingBookings || loadingGroups

  const bookingsByGroup = useMemo(() => {
    const map = new Map<string, Booking[]>()

    for (const g of [...groups, ...archivedGroups]) {
      map.set(g.id, [])
    }

    for (const b of bookings) {
      if (b.group_id) {
        const list = map.get(b.group_id)
        if (list) list.push(b)
      }
    }

    return map
  }, [bookings, groups, archivedGroups])

  const sharedBookings = useMemo(
    () => bookings.filter((b) => !b.group_id),
    [bookings],
  )

  const sharedDayGroups = useMemo(() => {
    const map = new Map<string, Booking[]>()
    for (const b of sharedBookings) {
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
  }, [sharedBookings])

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48 rounded-lg" />
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-40 rounded-xl" />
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
          Click a retreat to see schedule, meals, and transport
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

      {/* Shared bookings (no group assigned) */}
      {sharedBookings.length > 0 && (
        <div className="rounded-xl border border-dashed border-[#d4d0cc] bg-[#faf8f6] shadow-sm">
          <div className="p-4 pb-2">
            <h3 className="text-base font-bold text-[#5a4a3a]">
              Shared (All Groups)
            </h3>
            <p className="mt-0.5 text-xs text-[#9a9490]">
              {sharedBookings.length} booking{sharedBookings.length !== 1 ? 's' : ''} not assigned to a specific group
            </p>
          </div>
          <div className="px-4 pb-4 pt-1">
            {sharedDayGroups.map(({ date, bookings: dayBookings }) => (
              <div key={date} className="mt-3 first:mt-0">
                <h4 className="mb-2 border-b border-[#e8e4df] pb-1 text-sm font-semibold text-[#5a4a3a]">
                  {formatDate(date)}
                </h4>
                <div className="space-y-1">
                  {dayBookings.map((b) => {
                    const catMeta = CATEGORIES[b.category as BookingCategory]
                    return (
                      <div
                        key={b.id}
                        className="flex items-center gap-3 rounded-lg bg-white px-3 py-2 text-sm"
                      >
                        {catMeta && (
                          <span className="shrink-0 text-base">
                            {catMeta.icon}
                          </span>
                        )}
                        <span className="w-40 shrink-0 text-xs font-medium text-[#5a4a3a]">
                          {formatTimeRange(b.start_time, b.end_time)}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium text-[#1a1a1a]">
                          {b.title}
                          {b.teacher && (
                            <span className="ml-1 font-normal text-[#9a9490]">
                              w/ {b.teacher}
                            </span>
                          )}
                        </span>
                        {b.room && <RoomTag room={b.room} />}
                        <span className="shrink-0 text-xs text-[#9a9490]">
                          {b.pax} pax
                        </span>
                        <button
                          type="button"
                          onClick={() => handleEdit(b.id)}
                          className="shrink-0 text-[#c8c3bc] hover:text-[#5a4a3a] transition-colors"
                        >
                          ↗
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active groups */}
      <div className="space-y-4">
        {groups.map((g) => (
          <RetreatCard
            key={g.id}
            group={g}
            bookings={bookingsByGroup.get(g.id) ?? []}
            transportCount={transportCounts[g.id] ?? 0}
            onEdit={handleEdit}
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
              transportCount={transportCounts[g.id] ?? 0}
              onEdit={handleEdit}
              muted
            />
          ))}
        </div>
      )}

      <BookingModal
        open={modalOpen}
        bookingId={editingId}
        onClose={handleCloseModal}
        onSave={handleSave}
        onDelete={handleDelete}
        groups={groups}
        onCreateGroup={handleCreateGroup}
      />
    </div>
  )
}
