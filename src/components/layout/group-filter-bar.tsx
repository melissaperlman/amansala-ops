'use client'

import { useState, useCallback } from 'react'
import { useFilters } from '@/providers/filter-provider'
import { useGroups } from '@/hooks/use-groups'
import { GroupDialog, type GroupFormData } from '@/components/groups/group-dialog'
import { cn } from '@/lib/utils'
import { Plus } from 'lucide-react'

export function GroupFilterBar() {
  const { group: activeGroup, setGroup } = useFilters()
  const { groups, createGroup } = useGroups()
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set())
  const [showCreate, setShowCreate] = useState(false)

  const toggleHidden = useCallback((id: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }, [])

  const handleCreate = useCallback(
    async (data: GroupFormData) => {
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

  const visibleGroups = groups.filter((g) => !hiddenIds.has(g.id))
  const hiddenGroups = groups.filter((g) => hiddenIds.has(g.id))

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b border-[#e8e4df] bg-[#faf8f5] px-8 py-2">
        {/* GROUPS label */}
        <span className="mr-1 shrink-0 text-xs font-medium uppercase tracking-wide text-[#9a9490]">
          Groups
        </span>

        {/* All Groups pill -- always first */}
        <button
          onClick={() => setGroup(activeGroup === 'shared' ? null : 'shared')}
          className={cn(
            'flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all',
            activeGroup === 'shared'
              ? 'border-[#9a9490] bg-[#9a9490] text-white'
              : 'border-[#e8e4df] bg-white text-[#6b6560] hover:border-[#9a9490]',
          )}
        >
          <span
            className="inline-block size-2 rounded-full"
            style={{ backgroundColor: '#9a9490' }}
          />
          All Groups
        </button>

        {/* Group pills */}
        {visibleGroups.map((g) => {
          const isActive = activeGroup === g.id

          return (
            <div key={g.id} className="flex items-center gap-0.5">
              <button
                onClick={() => setGroup(isActive ? null : g.id)}
                className={cn(
                  'flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all',
                  isActive
                    ? 'border-transparent text-white shadow-sm'
                    : 'border-[#e8e4df] bg-white text-[#6b6560] hover:border-[#c5c0ba]',
                )}
                style={
                  isActive
                    ? { backgroundColor: g.color }
                    : undefined
                }
              >
                <span
                  className="inline-block size-2 rounded-full"
                  style={{ backgroundColor: g.color }}
                />
                {g.short_name || g.label}
                {g.pax > 0 && (
                  <span className={cn(
                    'ml-0.5 text-[11px]',
                    isActive ? 'font-semibold text-white' : 'font-medium text-[#9a9490]',
                  )}>
                    {g.pax} guests
                  </span>
                )}
              </button>
              <button
                onClick={() => toggleHidden(g.id)}
                className="text-[10px] text-[#9a9490] hover:text-[#1a1a1a] transition-colors"
                title="Hide group"
              >
                &times;
              </button>
            </div>
          )
        })}

        {/* + Add Group button */}
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-1 rounded-full border border-dashed border-[#c5c0ba] px-3 py-1 text-xs font-medium text-[#9a9490] hover:border-[#9a9490] hover:text-[#6b6560] transition-colors"
        >
          <Plus className="size-3" />
          Add Group
        </button>

        {/* Hidden groups - restore buttons */}
        {hiddenGroups.length > 0 && (
          <div className="ml-2 flex items-center gap-1 border-l border-[#e8e4df] pl-2">
            {hiddenGroups.map((g) => (
              <button
                key={g.id}
                onClick={() => toggleHidden(g.id)}
                className="flex items-center gap-1 rounded-full border border-dashed border-[#e8e4df] px-2 py-1 text-[10px] text-[#9a9490] hover:border-[#9a9490] hover:text-[#6b6560] transition-colors"
                title={`Restore ${g.label}`}
              >
                <span>&#8617;</span>
                {g.short_name || g.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Create Group dialog */}
      <GroupDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        onSave={handleCreate}
        title="Create Group"
      />
    </>
  )
}
