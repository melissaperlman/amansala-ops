'use client'

import { useState, useMemo, useCallback } from 'react'
import { useFilters } from '@/providers/filter-provider'
import { useBookings } from '@/hooks/use-bookings'
import { useGroups } from '@/hooks/use-groups'
import type { Booking } from '@/lib/types/database'
import {
  ROOM_COLORS,
  ROOM_TEXT_COLORS,
  ROOMS,
} from '@/lib/utils/constants'
import { formatDayShort, formatTimeRange, cmpTime } from '@/lib/utils/time'
import { getTeacherColor } from '@/lib/utils/colors'
import { BookingModal } from '@/components/schedule/booking-modal'
import { GroupTag } from '@/components/schedule/group-tag'
import { Skeleton } from '@/components/ui/skeleton'
import { Search } from 'lucide-react'

// ---------------------------------------------------------------------------
// Inline room dropdown for quick room changes
// ---------------------------------------------------------------------------

function RoomDropdown({
  booking,
  onChangeRoom,
}: {
  booking: Booking
  onChangeRoom: (bookingId: string, room: string) => void
}) {
  const bg = ROOM_COLORS[booking.room] ?? '#f1f5f9'
  const text = ROOM_TEXT_COLORS[booking.room] ?? '#334155'

  return (
    <select
      value={booking.room || ''}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => {
        e.stopPropagation()
        onChangeRoom(booking.id, e.target.value)
      }}
      className="h-5 cursor-pointer appearance-none rounded-full border-0 px-2 pr-5 text-[11px] font-medium outline-none"
      style={{
        backgroundColor: bg,
        color: text,
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='${encodeURIComponent(text)}' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 4px center',
      }}
    >
      <option value="">Unassigned</option>
      {ROOMS.map((r) => (
        <option key={r} value={r}>
          {r}
        </option>
      ))}
    </select>
  )
}

// ---------------------------------------------------------------------------
// Compact booking row for by-teacher view
// ---------------------------------------------------------------------------

function TeacherBookingRow({
  booking,
  groups,
  onEdit,
  onChangeRoom,
}: {
  booking: Booking
  groups: ReturnType<typeof useGroups>['groups']
  onEdit: (id: string) => void
  onChangeRoom: (bookingId: string, room: string) => void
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
      <span className="shrink-0">
        <RoomDropdown booking={booking} onChangeRoom={onChangeRoom} />
      </span>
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

function ByTeacherSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-8 w-full rounded-lg" />
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-5 w-40" />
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

export default function ByTeacherPage() {
  const { day, category, group } = useFilters()

  const { bookings, loading, updateBooking, createBooking, deleteBooking } =
    useBookings({
      date: day ?? undefined,
      category: category && category !== 'all' ? category : undefined,
      groupId: group ?? undefined,
    })

  const { groups, loading: groupsLoading, createGroup } = useGroups()

  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  // Extract unique teachers and group bookings by teacher
  const { teachers, bookingsByTeacher } = useMemo(() => {
    const map = new Map<string, Booking[]>()

    for (const b of bookings) {
      const teacher = b.teacher?.trim() || 'Unassigned'
      const list = map.get(teacher)
      if (list) list.push(b)
      else map.set(teacher, [b])
    }

    // Sort bookings within each teacher
    for (const [, list] of map) {
      list.sort((a, b) => {
        const dateCmp = a.date.localeCompare(b.date)
        if (dateCmp !== 0) return dateCmp
        return cmpTime(a.start_time, b.start_time)
      })
    }

    // Sort teachers alphabetically, but put "Unassigned" last
    const teacherNames = Array.from(map.keys()).sort((a, b) => {
      if (a === 'Unassigned') return 1
      if (b === 'Unassigned') return -1
      return a.localeCompare(b)
    })

    return { teachers: teacherNames, bookingsByTeacher: map }
  }, [bookings])

  // Filter teachers by search
  const filteredTeachers = useMemo(() => {
    if (!search.trim()) return teachers
    const q = search.toLowerCase()
    return teachers.filter((t) => t.toLowerCase().includes(q))
  }, [teachers, search])

  // Handlers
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

  const handleChangeRoom = useCallback(
    async (bookingId: string, room: string) => {
      await updateBooking(bookingId, { room })
    },
    [updateBooking],
  )

  if (loading || groupsLoading) {
    return (
      <div className="mx-auto max-w-[800px] px-7 py-4">
        <ByTeacherSkeleton />
      </div>
    )
  }

  if (bookings.length === 0) {
    return (
      <div className="mx-auto max-w-[800px] px-7 py-4">
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[#d6d0c8] px-6 py-16 text-center">
          <p className="text-sm text-[#8a8278]">No bookings found.</p>
          <p className="text-xs text-[#b0a99e]">
            Adjust your filters to see bookings grouped by teacher.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[800px] px-7 py-4">
      {/* Search input */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#b0a99e]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search teachers..."
          className="h-9 w-full rounded-lg border border-[#e8e4df] bg-white pl-9 pr-3 text-sm text-[#1a1a1a] placeholder:text-[#c8c3bc] outline-none transition-colors focus:border-[#b0a99e] focus:ring-2 focus:ring-[#e8e4df]"
        />
      </div>

      {filteredTeachers.length === 0 && (
        <p className="py-8 text-center text-sm text-[#8a8278]">
          No teachers match &ldquo;{search}&rdquo;
        </p>
      )}

      {/* Teacher sections */}
      <div className="flex flex-col gap-6">
        {filteredTeachers.map((teacherName) => {
          const teacherBookings = bookingsByTeacher.get(teacherName) ?? []
          const accent = getTeacherColor(teacherName)

          return (
            <section
              key={teacherName}
              className="overflow-hidden rounded-xl border border-[#e8e4df]"
              style={{ borderLeftWidth: '4px', borderLeftColor: accent }}
            >
              {/* Teacher header */}
              <div className="flex items-center gap-2.5 border-b border-[#e8e4df] bg-[#faf8f6] px-4 py-2.5">
                <span
                  className="inline-block size-2.5 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <h3 className="text-sm font-semibold text-[#1a1a1a]">
                  {teacherName}
                </h3>
                <span className="text-[11px] text-[#b0a99e]">
                  {teacherBookings.length}{' '}
                  {teacherBookings.length === 1 ? 'class' : 'classes'}
                </span>
              </div>

              {/* Booking rows */}
              <div className="flex flex-col divide-y divide-[#f0ece8]">
                {teacherBookings.map((booking) => (
                  <TeacherBookingRow
                    key={booking.id}
                    booking={booking}
                    groups={groups}
                    onEdit={handleEdit}
                    onChangeRoom={handleChangeRoom}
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
