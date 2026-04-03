'use client'

import { useState, useMemo, useCallback } from 'react'
import { useFilters } from '@/providers/filter-provider'
import { useBookings } from '@/hooks/use-bookings'
import { useGroups } from '@/hooks/use-groups'
import { useConflicts } from '@/hooks/use-conflicts'
import { useMergedMeals, type MergedMeal } from '@/hooks/use-merged-meals'
import { useMergedTours, type MergedTour } from '@/hooks/use-merged-tours'
import type { Booking, Group } from '@/lib/types/database'
import { CATEGORIES, CATEGORY_ORDER } from '@/lib/utils/constants'
import { formatTimeRange, cmpTime } from '@/lib/utils/time'
import { DaySection } from '@/components/schedule/day-section'
import { BookingCard } from '@/components/schedule/booking-card'
import { BookingModal } from '@/components/schedule/booking-modal'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus } from 'lucide-react'

// ---------------------------------------------------------------------------
// Compact row: Merged Meal
// ---------------------------------------------------------------------------

function MealRow({
  meal,
  groups,
  onEdit,
}: {
  meal: MergedMeal
  groups: Group[]
  onEdit: (id: string) => void
}) {
  const groupMap = new Map(groups.map((g) => [g.id, g]))

  return (
    <button
      type="button"
      onClick={() => meal.bookings[0] && onEdit(meal.bookings[0].id)}
      className="group/meal flex w-full items-center gap-3 rounded-lg border border-[#e8e4df] bg-white px-3 py-2 text-left transition-shadow hover:shadow-sm"
    >
      <span className="shrink-0 text-xs text-[#8a8278]">
        {formatTimeRange(meal.start_time, meal.end_time)}
      </span>
      <span className="min-w-0 truncate text-sm font-semibold text-[#1a1a1a]">
        {meal.title}
      </span>
      {meal.location && (
        <span className="shrink-0 text-[11px] text-[#b0a99e]">
          {meal.location}
        </span>
      )}
      <span className="ml-auto flex shrink-0 items-center gap-1.5">
        {meal.groupIds.map((gid) => {
          const g = groupMap.get(gid)
          if (!g) return null
          return (
            <span
              key={gid}
              className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium"
              style={{
                backgroundColor: `${g.color}18`,
                color: g.color,
              }}
            >
              <span
                className="inline-block size-1.5 rounded-full"
                style={{ backgroundColor: g.color }}
              />
              {g.pax}
            </span>
          )
        })}
        {meal.groupIds.length === 0 && (
          <span className="text-[10px] text-[#b0a99e]">Shared</span>
        )}
      </span>
    </button>
  )
}

// ---------------------------------------------------------------------------
// Compact row: Merged Tour / Soul
// ---------------------------------------------------------------------------

function TourRow({
  tour,
  groups,
  onEdit,
}: {
  tour: MergedTour
  groups: Group[]
  onEdit: (id: string) => void
}) {
  const groupMap = new Map(groups.map((g) => [g.id, g]))

  return (
    <button
      type="button"
      onClick={() => tour.bookings[0] && onEdit(tour.bookings[0].id)}
      className="group/tour flex w-full items-center gap-3 rounded-lg border border-[#e8e4df] bg-white px-3 py-2 text-left transition-shadow hover:shadow-sm"
    >
      <span className="shrink-0 text-xs text-[#8a8278]">
        {formatTimeRange(tour.start_time, tour.end_time)}
      </span>
      <span className="min-w-0 truncate text-sm font-semibold text-[#1a1a1a]">
        {tour.title}
      </span>
      {tour.price && (
        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
          {tour.price}
        </span>
      )}
      {tour.isOptional && (
        <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
          Optional
        </span>
      )}
      <span className="ml-auto flex shrink-0 items-center gap-1.5">
        {tour.groupIds.map((gid) => {
          const g = groupMap.get(gid)
          if (!g) return null
          return (
            <span
              key={gid}
              className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium"
              style={{
                backgroundColor: `${g.color}18`,
                color: g.color,
              }}
            >
              <span
                className="inline-block size-1.5 rounded-full"
                style={{ backgroundColor: g.color }}
              />
              {g.pax}
            </span>
          )
        })}
        {tour.groupIds.length === 0 && (
          <span className="text-[10px] text-[#b0a99e]">Shared</span>
        )}
      </span>
    </button>
  )
}

// ---------------------------------------------------------------------------
// Category section header
// ---------------------------------------------------------------------------

function CategoryHeader({ category }: { category: string }) {
  const config = CATEGORIES[category as keyof typeof CATEGORIES]
  if (!config) return null

  return (
    <h4 className="flex items-center gap-2 pt-2 text-xs font-semibold uppercase tracking-wider text-[#8a8278]">
      <span>{config.icon}</span>
      <span>{config.label}</span>
    </h4>
  )
}

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function ScheduleSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex flex-col gap-3">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function SchedulePage() {
  const { day, room, category, group } = useFilters()

  const { bookings, loading, createBooking, updateBooking, deleteBooking } =
    useBookings({
      date: day ?? undefined,
      room: room ?? undefined,
      category: category && category !== 'all' ? category : undefined,
      groupId: group ?? undefined,
    })

  const { groups, loading: groupsLoading, createGroup } = useGroups()
  const { conflicts } = useConflicts({ date: day ?? '' })

  const mergedMeals = useMergedMeals(bookings, groups)
  const mergedTours = useMergedTours(bookings, groups)

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [defaultDate, setDefaultDate] = useState<string | undefined>()

  // Conflict lookup set
  const conflictIds = useMemo(() => {
    const ids = new Set<string>()
    for (const c of conflicts) {
      ids.add(c.booking_id_a)
      ids.add(c.booking_id_b)
    }
    return ids
  }, [conflicts])

  // Group bookings by date
  const bookingsByDate = useMemo(() => {
    const map = new Map<string, Booking[]>()
    for (const b of bookings) {
      const existing = map.get(b.date)
      if (existing) {
        existing.push(b)
      } else {
        map.set(b.date, [b])
      }
    }
    return map
  }, [bookings])

  const sortedDates = useMemo(
    () => Array.from(bookingsByDate.keys()).sort(),
    [bookingsByDate],
  )

  // Merged meals/tours keyed by date
  const mealsByDate = useMemo(() => {
    const map = new Map<string, MergedMeal[]>()
    for (const m of mergedMeals) {
      const existing = map.get(m.date)
      if (existing) existing.push(m)
      else map.set(m.date, [m])
    }
    return map
  }, [mergedMeals])

  const toursByDate = useMemo(() => {
    const map = new Map<string, MergedTour[]>()
    for (const t of mergedTours) {
      const existing = map.get(t.date)
      if (existing) existing.push(t)
      else map.set(t.date, [t])
    }
    return map
  }, [mergedTours])

  // Handlers
  const handleEdit = useCallback((id: string) => {
    setEditingId(id)
    setModalOpen(true)
  }, [])

  const handleAddBooking = useCallback((date: string) => {
    setEditingId(null)
    setDefaultDate(date)
    setModalOpen(true)
  }, [])

  const handleCloseModal = useCallback(() => {
    setModalOpen(false)
    setEditingId(null)
    setDefaultDate(undefined)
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

  // Determine if we show categorized view (no single category filter)
  const showCategorized = !category || category === 'all'

  // Render a single day with category grouping
  const renderCategorizedDay = (date: string) => {
    const dayBookings = bookingsByDate.get(date) ?? []
    const dayMeals = mealsByDate.get(date) ?? []
    const dayTours = toursByDate.get(date) ?? []
    const groupMap = new Map(groups.map((g) => [g.id, g]))

    // Classes are bookings with category 'classes'
    const classBookings = dayBookings
      .filter((b) => b.category === 'classes')
      .sort((a, b) => cmpTime(a.start_time, b.start_time))

    return (
      <div key={date} className="flex flex-col gap-3">
        {/* Classes */}
        {classBookings.length > 0 && (
          <div className="flex flex-col gap-2">
            <CategoryHeader category="classes" />
            {classBookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                group={
                  booking.group_id
                    ? groupMap.get(booking.group_id) ?? null
                    : null
                }
                onEdit={handleEdit}
                hasConflict={conflictIds.has(booking.id)}
              />
            ))}
          </div>
        )}

        {/* Tours / Soul */}
        {dayTours.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <CategoryHeader category="tours" />
            {dayTours.map((tour) => (
              <TourRow
                key={tour.key}
                tour={tour}
                groups={groups}
                onEdit={handleEdit}
              />
            ))}
          </div>
        )}

        {/* Meals */}
        {dayMeals.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <CategoryHeader category="meals" />
            {dayMeals.map((meal) => (
              <MealRow
                key={meal.key}
                meal={meal}
                groups={groups}
                onEdit={handleEdit}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  if (loading || groupsLoading) {
    return (
      <div className="mx-auto max-w-[800px] px-7 py-4">
        <ScheduleSkeleton />
      </div>
    )
  }

  if (bookings.length === 0) {
    return (
      <div className="mx-auto max-w-[800px] px-7 py-4">
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[#d6d0c8] px-6 py-16 text-center">
          <p className="text-sm text-[#8a8278]">No bookings found.</p>
          <p className="text-xs text-[#b0a99e]">
            Adjust your filters or add a new booking to get started.
          </p>
          <button
            onClick={() => handleAddBooking(day ?? new Date().toISOString().slice(0, 10))}
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#1a1a1a] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#333]"
          >
            <Plus className="size-4" />
            New Booking
          </button>
        </div>

        <BookingModal
          open={modalOpen}
          bookingId={editingId}
          defaultDate={defaultDate}
          onClose={handleCloseModal}
          onSave={handleSave}
          onDelete={handleDelete}
          groups={groups}
          onCreateGroup={handleCreateGroup}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[800px] px-7 py-4">
      <div className="flex flex-col gap-8">
        {sortedDates.map((date) => (
          <section key={date} className="flex flex-col gap-3">
            {/* Use DaySection when a specific category is selected */}
            {!showCategorized ? (
              <DaySection
                date={date}
                bookings={bookingsByDate.get(date) ?? []}
                groups={groups}
                category={category}
                onEditBooking={handleEdit}
                onAddBooking={handleAddBooking}
              />
            ) : (
              <>
                {/* Day heading */}
                <div className="flex items-baseline gap-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8a8278]">
                    {new Date(date + 'T12:00:00').toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </h3>
                  <span className="text-[11px] text-[#b0a99e]">
                    {(bookingsByDate.get(date) ?? []).length} items
                  </span>
                </div>

                {renderCategorizedDay(date)}

                {/* Add item button */}
                <button
                  onClick={() => handleAddBooking(date)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#d6d0c8] px-4 py-2.5 text-sm text-[#8a8278] transition-colors hover:border-[#b0a99e] hover:bg-[#faf8f6] hover:text-[#5a5349]"
                >
                  <Plus className="size-4" />
                  Add Item
                </button>
              </>
            )}
          </section>
        ))}
      </div>

      <BookingModal
        open={modalOpen}
        bookingId={editingId}
        defaultDate={defaultDate}
        onClose={handleCloseModal}
        onSave={handleSave}
        onDelete={handleDelete}
        groups={groups}
      />
    </div>
  )
}
