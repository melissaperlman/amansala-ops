'use client'

import type { Group } from '@/lib/types/database'
import { cn } from '@/lib/utils'

interface GroupTagProps {
  group: Group | null
  showPax?: boolean
}

/**
 * Group identifier tag with colored dot and label.
 * When group is null or shared, shows "Shared" in gray.
 */
export function GroupTag({ group, showPax = false }: GroupTagProps) {
  if (!group) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#8a8278]">
        <span className="inline-block size-2 rounded-full bg-[#c8c3bc]" />
        Shared
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium">
      <span
        className="inline-block size-2 rounded-full"
        style={{ backgroundColor: group.color }}
      />
      <span style={{ color: group.color }}>{group.short_name || group.label}</span>
      {showPax && group.pax > 0 && (
        <span className="text-[#8a8278]">({group.pax})</span>
      )}
    </span>
  )
}
