'use client'

import { useCallback, useMemo, useState } from 'react'
import { useBookings } from '@/hooks/use-bookings'
import { useGroups } from '@/hooks/use-groups'
import { useDietary } from '@/hooks/use-dietary'
import { useMergedMeals, type MergedMeal } from '@/hooks/use-merged-meals'
import type { DietaryProfile, Group } from '@/lib/types/database'
import { formatDate, formatDayShort, formatTimeRange } from '@/lib/utils/time'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// DietaryPanel -- expandable per-group dietary editing
// ---------------------------------------------------------------------------

interface DietaryPanelProps {
  meal: MergedMeal
  groups: Group[]
  profiles: DietaryProfile[]
  onUpdate: (
    groupId: string,
    data: Omit<DietaryProfile, 'id' | 'group_id'>,
  ) => Promise<DietaryProfile | null>
}

function DietaryPanel({ meal, groups, profiles, onUpdate }: DietaryPanelProps) {
  const [saving, setSaving] = useState<Record<string, boolean>>({})

  const relevantGroups = groups.filter(
    (g) => meal.groupIds.length === 0 || meal.groupIds.includes(g.id),
  )

  const handleChange = useCallback(
    async (
      groupId: string,
      field: keyof Omit<DietaryProfile, 'id' | 'group_id'>,
      value: string | number,
    ) => {
      const existing = profiles.find((p) => p.group_id === groupId)
      const data: Omit<DietaryProfile, 'id' | 'group_id'> = {
        vegans: existing?.vegans ?? 0,
        vegetarians: existing?.vegetarians ?? 0,
        gluten_free: existing?.gluten_free ?? 0,
        allergies_text: existing?.allergies_text ?? '',
        [field]: value,
      }

      setSaving((prev) => ({ ...prev, [groupId]: true }))
      await onUpdate(groupId, data)
      setTimeout(() => {
        setSaving((prev) => ({ ...prev, [groupId]: false }))
      }, 1200)
    },
    [profiles, onUpdate],
  )

  return (
    <div className="mt-3 space-y-3 rounded-lg border border-[#e8e4df] bg-[#faf8f6] p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#9a9490]">
        Dietary Details by Group
      </p>
      {relevantGroups.length === 0 && (
        <p className="text-sm text-[#9a9490]">No groups associated with this meal.</p>
      )}
      {relevantGroups.map((group) => {
        const profile = profiles.find((p) => p.group_id === group.id)
        const isSaving = saving[group.id]

        return (
          <div key={group.id} className="space-y-2">
            <div className="flex items-center gap-2">
              <span
                className="inline-block size-2.5 rounded-full"
                style={{ backgroundColor: group.color }}
              />
              <span className="text-sm font-medium" style={{ color: group.color }}>
                {group.short_name || group.label}
              </span>
              {isSaving && (
                <span className="text-xs font-medium text-[#4a8c5c]">
                  &#10003; Saved
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] text-[#9a9490]">Vegans</label>
                <Input
                  type="number"
                  min={0}
                  className="h-7 text-sm"
                  value={profile?.vegans ?? 0}
                  onChange={(e) =>
                    handleChange(group.id, 'vegans', parseInt(e.target.value) || 0)
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#9a9490]">Vegetarians</label>
                <Input
                  type="number"
                  min={0}
                  className="h-7 text-sm"
                  value={profile?.vegetarians ?? 0}
                  onChange={(e) =>
                    handleChange(group.id, 'vegetarians', parseInt(e.target.value) || 0)
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#9a9490]">Gluten Free</label>
                <Input
                  type="number"
                  min={0}
                  className="h-7 text-sm"
                  value={profile?.gluten_free ?? 0}
                  onChange={(e) =>
                    handleChange(group.id, 'gluten_free', parseInt(e.target.value) || 0)
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#9a9490]">Allergies</label>
                <Textarea
                  className="min-h-7 text-sm"
                  rows={1}
                  value={profile?.allergies_text ?? ''}
                  onChange={(e) =>
                    handleChange(group.id, 'allergies_text', e.target.value)
                  }
                />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// MealRow -- single merged meal row with expandable dietary
// ---------------------------------------------------------------------------

interface MealRowProps {
  meal: MergedMeal
  groups: Group[]
  profiles: DietaryProfile[]
  onUpdateDietary: DietaryPanelProps['onUpdate']
}

function MealRow({ meal, groups, profiles, onUpdateDietary }: MealRowProps) {
  const [expanded, setExpanded] = useState(false)

  /** Aggregate dietary counts across all relevant groups for this meal. */
  const dietarySummary = useMemo(() => {
    const relevantGroupIds =
      meal.groupIds.length > 0 ? meal.groupIds : groups.map((g) => g.id)

    let vegans = 0
    let vegetarians = 0
    let glutenFree = 0
    let hasAllergy = false

    for (const gid of relevantGroupIds) {
      const p = profiles.find((pr) => pr.group_id === gid)
      if (p) {
        vegans += p.vegans
        vegetarians += p.vegetarians
        glutenFree += p.gluten_free
        if (p.allergies_text.trim()) hasAllergy = true
      }
    }

    return { vegans, vegetarians, glutenFree, hasAllergy }
  }, [meal.groupIds, groups, profiles])

  const totalPax = meal.bookings.reduce((s, b) => s + b.pax, 0)

  return (
    <div className="rounded-xl border border-[#e8e4df] bg-white p-4 shadow-sm transition-shadow hover:shadow-md">
      <button
        type="button"
        className="flex w-full items-start gap-4 text-left"
        onClick={() => setExpanded(!expanded)}
      >
        {/* Time range */}
        <div className="w-36 shrink-0">
          <span className="text-sm font-bold text-[#1a1a1a]">
            {formatTimeRange(meal.start_time, meal.end_time)}
          </span>
        </div>

        {/* Title + location */}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-sm font-medium text-[#1a1a1a]">{meal.title}</span>
          {meal.location && (
            <span className="inline-flex w-fit items-center rounded-full bg-[#f0ebe5] px-2 py-0.5 text-[11px] font-medium text-[#5a4a3a]">
              {meal.location}
            </span>
          )}
        </div>

        {/* Group pax chips */}
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {meal.groupIds.map((gid) => {
            const g = groups.find((gr) => gr.id === gid)
            if (!g) return null
            return (
              <span
                key={gid}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
                style={{ backgroundColor: g.color }}
              >
                <span
                  className="inline-block size-1.5 rounded-full bg-white/60"
                />
                {g.pax}
              </span>
            )
          })}
          {totalPax > 0 && meal.groupIds.length > 1 && (
            <span className="text-[11px] font-medium text-[#9a9490]">
              = {totalPax}
            </span>
          )}
        </div>

        {/* Dietary summary chips */}
        <div className="flex shrink-0 flex-wrap items-center gap-1">
          {dietarySummary.vegans > 0 && (
            <span className="inline-flex items-center rounded-full bg-[#d4edda] px-2 py-0.5 text-[11px] font-medium text-[#155724]">
              &#127793; {dietarySummary.vegans} vegan
            </span>
          )}
          {dietarySummary.vegetarians > 0 && (
            <span className="inline-flex items-center rounded-full bg-[#e8f5e9] px-2 py-0.5 text-[11px] font-medium text-[#2e7d32]">
              &#129367; {dietarySummary.vegetarians} veg
            </span>
          )}
          {dietarySummary.glutenFree > 0 && (
            <span className="inline-flex items-center rounded-full bg-[#fff9c4] px-2 py-0.5 text-[11px] font-medium text-[#827717]">
              &#127806; {dietarySummary.glutenFree} GF
            </span>
          )}
          {dietarySummary.hasAllergy && (
            <span className="inline-flex items-center rounded-full bg-[#fce4ec] px-2 py-0.5 text-[11px] font-medium text-[#c62828]">
              &#9888; Allergy
            </span>
          )}
        </div>

        {/* Expand chevron */}
        <span
          className={cn(
            'mt-0.5 text-[#9a9490] transition-transform',
            expanded && 'rotate-180',
          )}
        >
          &#9662;
        </span>
      </button>

      {expanded && (
        <DietaryPanel
          meal={meal}
          groups={groups}
          profiles={profiles}
          onUpdate={onUpdateDietary}
        />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Meals Calendar Page
// ---------------------------------------------------------------------------

export default function MealsPage() {
  const { bookings, loading: loadingBookings } = useBookings({ category: 'meals' })
  const { groups, loading: loadingGroups } = useGroups()
  const { profiles, loading: loadingDietary, updateDietary } = useDietary()

  const mergedMeals = useMergedMeals(bookings, groups)

  const loading = loadingBookings || loadingGroups || loadingDietary

  /** Unique sorted dates from meals. */
  const dates = useMemo(() => {
    const set = new Set(mergedMeals.map((m) => m.date))
    return Array.from(set).sort()
  }, [mergedMeals])

  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const activeDate = selectedDate ?? dates[0] ?? null

  /** Meals for the active day. */
  const dayMeals = useMemo(
    () => mergedMeals.filter((m) => m.date === activeDate),
    [mergedMeals, activeDate],
  )

  /** Total pax for the active day. */
  const dayTotalPax = useMemo(
    () => dayMeals.reduce((s, m) => s + m.bookings.reduce((a, b) => a + b.pax, 0), 0),
    [dayMeals],
  )

  // --- Loading skeleton ---
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex gap-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-16 rounded-full" />
          ))}
        </div>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
    )
  }

  // --- Empty state ---
  if (mergedMeals.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <span className="text-5xl">&#127869;</span>
        <h2 className="mt-4 text-lg font-semibold text-[#1a1a1a]">No meals scheduled</h2>
        <p className="mt-1 text-sm text-[#9a9490]">
          Meals will appear here once bookings are added.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page title */}
      <div>
        <h1 className="font-heading text-xl font-semibold text-[#1a1a1a]">
          Meals Calendar
        </h1>
        <p className="mt-1 text-sm text-[#9a9490]">
          All meals across groups with dietary requirements.
        </p>
      </div>

      {/* Day navigation pills */}
      <div className="flex flex-wrap gap-2">
        {dates.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setSelectedDate(d)}
            className={cn(
              'rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
              d === activeDate
                ? 'bg-[#b07340] text-white shadow-sm'
                : 'bg-[#f5f0eb] text-[#5a4a3a] hover:bg-[#e8e4df]',
            )}
          >
            {formatDayShort(d)}
          </button>
        ))}
      </div>

      {/* Day header with pax summary */}
      {activeDate && (
        <div className="flex items-baseline gap-4">
          <h2 className="text-lg font-semibold text-[#1a1a1a]">
            {formatDate(activeDate)}
          </h2>
          <span className="rounded-full bg-[#f5f0eb] px-3 py-0.5 text-sm font-medium text-[#5a4a3a]">
            {dayTotalPax} total pax
          </span>
        </div>
      )}

      {/* Meal rows */}
      <div className="space-y-3">
        {dayMeals.map((meal) => (
          <MealRow
            key={meal.key}
            meal={meal}
            groups={groups}
            profiles={profiles}
            onUpdateDietary={updateDietary}
          />
        ))}
        {dayMeals.length === 0 && activeDate && (
          <p className="py-8 text-center text-sm text-[#9a9490]">
            No meals scheduled for this day.
          </p>
        )}
      </div>
    </div>
  )
}
