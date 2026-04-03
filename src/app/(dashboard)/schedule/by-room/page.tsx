'use client'

import { useState, useMemo, useCallback } from 'react'
import { useFilters } from '@/providers/filter-provider'
import { useBookings } from '@/hooks/use-bookings'
import { useGroups } from '@/hooks/use-groups'
import type { Booking } from '@/lib/types/database'
import { ROOMS, ROOM_COLORS, ROOM_TEXT_COLORS } from '@/lib/utils/constants'
import { formatDayShort, formatTimeRange, cmpTime } from '@/lib/utils/time'
import { BookingModal } from '@/components/schedule/booking-modal'
import { TeacherChip } from '@/components/schedule/teacher-chip'
import { GroupTag } from '@/components/schedule/group-tag'
import { Skeleton } from '@/components/ui/skeleton'
import { ArrowUpDown } from 'lucide-react'

// ---------------------------------------------------------------------------
// Sort options
// ---------------------------------------------------------------------------

type SortKey = 'time' | 'title'

// ---------------------------------------------------------------------------
// Compact booking row for by-room view
// ---------------------------------------------------------------------------

function RoomBookingRow({
  booking,
  groups,
  onEdit,
}: {
  booking: Booking
  groups: ReturnType<typeof useGroups>['groups']
  onEdit: (id: string) => void
}) {
  const groupMap = new Map(groups.map((g) => [g.id, g]))
  const group = booking.group_id ? groupMap.get(booking.group_id) ?? null : null

  return (
    <button
      type="button"
      onClick={() => onEdit(booking.id)}
      className="group/row flex w-full items-center gap-3 rounded-lg bg-white px-3 py-2 text-left transition-colors hover:bg-[#faf8f6]"
    >
      <span className="w-14 shrink-0 text-xs font-medium text-[#8a8278]">
        {formatDayShort(booking.date)}
      </span>
      <span className="w-[140px] shrink-0 text-[11px] text-[#8a8278]">
        {formatTimeRange(booking.start_time, booking.end_time)}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#1a1a1a]">
        {booking.title}
      </span>
      {booking.teacher && (
        <span className="shrink-0">
          <TeacherChip name={booking.teacher} />
        </span>
      )}
      <span className="shrink-0">
        <GroupTag group={group} />
      </span>
      {booking.pax > 0 && (
        <span className="shrink-0 text-[11px] text-[#8a8278]">
          {booking.pax}p
        </span>
      )}
    </button>
  )
}

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function ByRoomSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function ByRoomPage() {
  const { day, category, group } = useFilters()

  const { bookings, loading, updateBooking, createBooking, deleteBooking } =
    useBookings({
      date: day ?? undefined,
      category: category && category !== 'all' ? category : undefined,
      groupId: group ?? undefined,
    })

  const { groups, loading: groupsLoading, createGroup } = useGroups()

  const [sortKey, setSortKey] = useState<SortKey>('time')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  // Room ordering: known rooms first, then unassigned
  const roomOrder = useMemo(() => [...ROOMS, ''], [])

  // Group bookings by room
  const bookingsByRoom = useMemo(() => {
    const map = new Map<string, Booking[]>()

    for (const roomName of roomOrder) {
      map.set(roomName, [])
    }

    for (const b of bookings) {
      const key = ROOMS.includes(b.room as typeof ROOMS[number]) ? b.room : ''
      const list = map.get(key)
      if (list) list.push(b)
      else map.set(key, [b])
    }

    // Sort within each room
    for (const [, list] of map) {
      list.sort((a, b) => {
        if (sortKey === 'title') return a.title.localeCompare(b.title)
        // Default: by date then time
        const dateCmp = a.date.localeCompare(b.date)
        if (dateCmp !== 0) return dateCmp
        return cmpTime(a.start_time, b.start_time)
      })
    }

    return map
  }, [bookings, roomOrder, sortKey])

  // Only show rooms that have bookings
  const activeRooms = useMemo(
    () => roomOrder.filter((r) => (bookingsByRoom.get(r)?.length ?? 0) > 0),
    [roomOrder, bookingsByRoom],
  )

  const handleEdit = useCallback((id: string) => {
    setEditingId(id)
    setModalOpen(true)
  }, [])

  const handleCloseModal = useCallback(() => {
    setModalOpen(false)
    setEditingId(null)
  }, [])

  const handleSave = useCallback(
    async (data: Partial<Booking>) => {
      if (data.id) {
        const { id, ...rest } = data
        await updateBooking(id, rest)
      } else {
        await createBooking(data as Omit<Booking, 'id' | 'version' | 'updated_at'>)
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

  if (loading || groupsLoading) {
    return (
      <div className="mx-auto max-w-[800px] px-7 py-4">
        <ByRoomSkeleton />
      </div>
    )
  }

  if (bookings.length === 0) {
    return (
      <div className="mx-auto max-w-[800px] px-7 py-4">
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[#d6d0c8] px-6 py-16 text-center">
          <p className="text-sm text-[#8a8278]">No bookings found.</p>
          <p className="text-xs text-[#b0a99e]">
            Adjust your filters to see bookings grouped by room.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[800px] px-7 py-4">
      {/* Sort controls */}
      <div className="mb-4 flex items-center gap-2">
        <ArrowUpDown className="size-3.5 text-[#8a8278]" />
        <span className="text-xs text-[#8a8278]">Sort:</span>
        {(['time', 'title'] as const).map((key) => (
          <button
            key={key}
            onClick={() => setSortKey(key)}
            className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
              sortKey === key
                ? 'bg-[#1a1a1a] text-white'
                : 'bg-[#f5f3f0] text-[#8a8278] hover:bg-[#ece9e4]'
            }`}
          >
            {key === 'time' ? 'Time' : 'Title'}
          </button>
        ))}
      </div>

      {/* Room sections */}
      <div className="flex flex-col gap-6">
        {activeRooms.map((roomName) => {
          const roomBookings = bookingsByRoom.get(roomName) ?? []
          const displayName = roomName || 'Unassigned'
          const borderColor = ROOM_COLORS[roomName] ?? '#c8c3bc'
          const textColor = ROOM_TEXT_COLORS[roomName] ?? '#8a8278'

          return (
            <section
              key={roomName || '__unassigned'}
              className="overflow-hidden rounded-xl border border-[#e8e4df]"
              style={{ borderLeftWidth: '4px', borderLeftColor: borderColor }}
            >
              {/* Room header */}
              <div className="flex items-center gap-2.5 border-b border-[#e8e4df] bg-[#faf8f6] px-4 py-2.5">
                <span
                  className="inline-block size-2.5 rounded-full"
                  style={{ backgroundColor: borderColor }}
                />
                <h3
                  className="text-sm font-semibold"
                  style={{ color: textColor }}
                >
                  {displayName}
                </h3>
                <span className="text-[11px] text-[#b0a99e]">
                  {roomBookings.length}{' '}
                  {roomBookings.length === 1 ? 'booking' : 'bookings'}
                </span>
              </div>

              {/* Booking rows */}
              <div className="flex flex-col divide-y divide-[#f0ece8]">
                {roomBookings.map((booking) => (
                  <RoomBookingRow
                    key={booking.id}
                    booking={booking}
                    groups={groups}
                    onEdit={handleEdit}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </div>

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
