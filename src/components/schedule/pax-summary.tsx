'use client'

import type { Group } from '@/lib/types/database'

interface PaxSummaryProps {
  groups: Array<{ group: Group; pax: number }>
  total?: number
}

/**
 * Pax count display with colored chips per group and a black total pill.
 */
export function PaxSummary({ groups, total }: PaxSummaryProps) {
  const computedTotal = total ?? groups.reduce((sum, g) => sum + g.pax, 0)

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {groups.map(({ group, pax }) => (
        <span
          key={group.id}
          className="inline-flex h-5 items-center gap-1 rounded-full px-2 text-[11px] font-medium"
          style={{
            backgroundColor: `${group.color}20`,
            color: group.color,
          }}
        >
          {group.short_name || group.label}: {pax}
        </span>
      ))}
      {computedTotal > 0 && (
        <span className="inline-flex h-5 items-center rounded-full bg-[#1a1a1a] px-2 text-[11px] font-semibold text-white">
          {computedTotal} pax
        </span>
      )}
    </div>
  )
}
