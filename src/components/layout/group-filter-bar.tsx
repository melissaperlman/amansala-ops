'use client'

import { useEffect, useState, useCallback } from 'react'
import { useFilters } from '@/providers/filter-provider'
import { useSupabase } from '@/providers/supabase-provider'
import { cn } from '@/lib/utils'
import type { Group } from '@/lib/types/database'

export function GroupFilterBar() {
  const supabase = useSupabase()
  const { group: activeGroup, setGroup } = useFilters()
  const [groups, setGroups] = useState<Group[]>([])
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    async function fetchGroups() {
      const { data } = await supabase
        .from('groups')
        .select('*')
        .eq('is_archived', false)
        .order('arrival_date', { ascending: true })

      if (data) setGroups(data as Group[])
    }
    fetchGroups()
  }, [supabase])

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

  const visibleGroups = groups.filter((g) => !hiddenIds.has(g.id))
  const archivedGroups = groups.filter((g) => hiddenIds.has(g.id))

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-[#e8e4df] bg-[#faf8f5] px-8 py-2">
      {/* Shared pill -- always first */}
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
        Shared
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
                <span className="ml-0.5 rounded bg-[#1a1a1a]/80 px-1.5 py-px text-[10px] font-semibold text-white">
                  {g.pax}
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

      {/* Archived / hidden groups - restore buttons */}
      {archivedGroups.length > 0 && (
        <div className="ml-2 flex items-center gap-1 border-l border-[#e8e4df] pl-2">
          {archivedGroups.map((g) => (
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
  )
}
