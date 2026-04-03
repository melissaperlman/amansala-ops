'use client'

interface ConflictBadgeProps {
  count?: number
}

const CONFLICT_COLOR = '#e8703a'

/**
 * Orange pill indicating scheduling conflicts.
 * Shows count when provided, otherwise a single "Conflict" label.
 */
export function ConflictBadge({ count }: ConflictBadgeProps) {
  const label =
    count !== undefined && count > 1
      ? `${count} conflicts`
      : 'Conflict'

  return (
    <span
      className="inline-flex h-5 items-center gap-1 rounded-full px-2 text-[11px] font-semibold"
      style={{
        backgroundColor: `${CONFLICT_COLOR}20`,
        color: CONFLICT_COLOR,
      }}
    >
      <span aria-hidden>&#x26A1;</span>
      {label}
    </span>
  )
}
