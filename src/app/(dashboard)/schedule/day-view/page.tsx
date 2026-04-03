'use client'

import { useCallback, useMemo, useState } from 'react'
import { useBookings } from '@/hooks/use-bookings'
import { useGroups } from '@/hooks/use-groups'
import { useConflicts } from '@/hooks/use-conflicts'
import { useFilters } from '@/providers/filter-provider'
import { TimeGrid } from '@/components/day-view/time-grid'
import { BookingModal } from '@/components/schedule/booking-modal'
import { formatDate, formatDayShort } from '@/lib/utils/time'
import { ROOMS } from '@/lib/utils/constants'
import type { Booking } from '@/lib/types/database'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Get today's date as an ISO string (YYYY-MM-DD). */
function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

/** Build an array of ISO date strings: today +/- N days. */
function buildDayRange(center: string, range: number): string[] {
  const dates: string[] = []
  const base = new Date(center + 'T12:00:00')
  for (let offset = -range; offset <= range; offset++) {
    const d = new Date(base)
    d.setDate(d.getDate() + offset)
    dates.push(d.toISOString().slice(0, 10))
  }
  return dates
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function DayViewPage() {
  const today = todayISO()
  const { day, setDay } = useFilters()
  const selectedDate = day ?? today

  // Day navigation range: selected date +/- 7 days
  const dayRange = useMemo(() => buildDayRange(today, 7), [today])

  // Data hooks
  const { bookings, loading, createBooking, updateBooking, deleteBooking } =
    useBookings({ date: selectedDate })
  const { groups, createGroup } = useGroups()
  const { conflicts: rawConflicts } = useConflicts({ date: selectedDate })

  // Flatten conflict IDs into a Set for O(1) lookup
  const conflictIds = useMemo(() => {
    const ids = new Set<string>()
    for (const c of rawConflicts) {
      ids.add(c.booking_id_a)
      ids.add(c.booking_id_b)
    }
    return ids
  }, [rawConflicts])

  // Separate assigned vs unassigned bookings
  const assignedBookings = useMemo(
    () => bookings.filter((b) => ROOMS.includes(b.room as typeof ROOMS[number])),
    [bookings],
  )
  const unassignedBookings = useMemo(
    () => bookings.filter((b) => !ROOMS.includes(b.room as typeof ROOMS[number])),
    [bookings],
  )

  // ── Modal state ──
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [defaultRoom, setDefaultRoom] = useState<string | undefined>()
  const [defaultTime, setDefaultTime] = useState<string | undefined>()

  const handleCellClick = useCallback(
    (room: string, time: string) => {
      setEditingId(null)
      setDefaultRoom(room)
      setDefaultTime(time)
      setModalOpen(true)
    },
    [],
  )

  const handleEventClick = useCallback((bookingId: string) => {
    setEditingId(bookingId)
    setDefaultRoom(undefined)
    setDefaultTime(undefined)
    setModalOpen(true)
  }, [])

  const handleMoveBooking = useCallback(
    async (
      id: string,
      newRoom: string,
      newStartTime: string,
      newEndTime: string,
    ) => {
      await updateBooking(id, {
        room: newRoom,
        start_time: newStartTime,
        end_time: newEndTime,
      })
    },
    [updateBooking],
  )

  const handleSave = useCallback(
    async (data: Partial<Booking>) => {
      if (data.id) {
        const { id, ...rest } = data
        await updateBooking(id, rest)
      } else {
        await createBooking({
          title: data.title ?? '',
          teacher: data.teacher ?? '',
          date: selectedDate,
          start_time: data.start_time ?? '09:00:00',
          end_time: data.end_time ?? '10:00:00',
          room: data.room ?? '',
          pax: data.pax ?? 0,
          notes: data.notes ?? '',
          category: data.category ?? 'classes',
          status: data.status ?? 'confirmed',
          is_optional: data.is_optional ?? false,
          price: data.price ?? '',
          cost_pp: data.cost_pp ?? 0,
          price_pp: data.price_pp ?? 0,
          location: data.location ?? '',
          subtitle: data.subtitle ?? '',
          group_id: data.group_id ?? null,
          legacy_id: null,
          updated_by: null,
        })
      }
      setModalOpen(false)
    },
    [selectedDate, createBooking, updateBooking],
  )

  const handleDelete = useCallback(
    async (id: string) => {
      await deleteBooking(id)
      setModalOpen(false)
    },
    [deleteBooking],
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

  return (
    <div className="flex flex-col gap-4">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#2a2520]">Day View</h1>
          <p className="text-sm text-[#8a8278]">{formatDate(selectedDate)}</p>
        </div>
      </div>

      {/* ── Day navigation ── */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {dayRange.map((d) => {
          const isToday = d === today
          const isSelected = d === selectedDate
          return (
            <button
              key={d}
              type="button"
              onClick={() => setDay(d)}
              className={[
                'flex-shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                isSelected
                  ? 'border-[#2a2520] bg-[#2a2520] text-white'
                  : isToday
                    ? 'border-[#e8703a] bg-[#e8703a]/10 text-[#e8703a] hover:bg-[#e8703a]/20'
                    : 'border-[#e8e4df] bg-white text-[#5a544c] hover:bg-[#f5f0eb]',
              ].join(' ')}
            >
              {formatDayShort(d)}
            </button>
          )
        })}
      </div>

      {/* ── Grid ── */}
      {loading ? (
        <div className="flex h-64 items-center justify-center text-sm text-[#8a8278]">
          Loading schedule...
        </div>
      ) : (
        <div className="rounded-xl border border-[#e8e4df] bg-white shadow-sm">
          <TimeGrid
            date={selectedDate}
            bookings={assignedBookings}
            groups={groups}
            conflicts={conflictIds}
            onCellClick={handleCellClick}
            onEventClick={handleEventClick}
            onMoveBooking={handleMoveBooking}
          />
        </div>
      )}

      {/* ── Unassigned bookings ── */}
      {unassignedBookings.length > 0 && (
        <div className="rounded-xl border border-[#e8e4df] bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-[#5a544c]">
            Unassigned Bookings
            <span className="ml-1.5 inline-flex size-5 items-center justify-center rounded-full bg-[#e8703a]/10 text-[10px] font-bold text-[#e8703a]">
              {unassignedBookings.length}
            </span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {unassignedBookings.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => handleEventClick(b.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#e8e4df] bg-[#faf8f5] px-3 py-1.5 text-xs text-[#5a544c] transition-colors hover:border-[#c5b8a8] hover:bg-[#f5f0eb]"
              >
                <span className="font-medium">{b.title}</span>
                <span className="text-[#8a8278]">
                  {b.start_time.slice(0, 5)}
                </span>
                {b.room && (
                  <span className="rounded bg-[#e8e4df] px-1 text-[10px] text-[#8a8278]">
                    {b.room}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Booking modal ── */}
      <BookingModal
        open={modalOpen}
        bookingId={editingId}
        defaultDate={selectedDate}
        defaultRoom={defaultRoom}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        onDelete={handleDelete}
        groups={groups}
        onCreateGroup={handleCreateGroup}
      />
    </div>
  )
}
