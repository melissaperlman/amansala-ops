'use client'

import type { Booking, Group } from '@/lib/types/database'
import { fmt12 } from '@/lib/utils/time'

interface GridEventProps {
  booking: Booking
  group?: Group | null
  hasConflict: boolean
  topPx: number
  heightPx: number
  onClick: () => void
}

/** Category-based color palettes for event blocks. */
const CATEGORY_STYLES: Record<
  string,
  { bg: string; border: string; text: string }
> = {
  classes: { bg: '#e8f0e4', border: '#b8d4b0', text: '#2a5a20' },
  meals: { bg: '#f5f0e6', border: '#e0d4be', text: '#8a7a60' },
  tours: { bg: '#e0eaf5', border: '#a8c5da', text: '#1a4a6e' },
  soul: { bg: '#f3e8f5', border: '#c5b8d4', text: '#4a2a6a' },
}

const DEFAULT_STYLE = { bg: '#f1f5f9', border: '#cbd5e1', text: '#334155' }

/**
 * A single event block rendered absolutely inside a room column.
 * Color is derived from the booking category. Conflicts get an orange border.
 */
export function GridEvent({
  booking,
  group,
  hasConflict,
  topPx,
  heightPx,
  onClick,
}: GridEventProps) {
  const palette = CATEGORY_STYLES[booking.category] ?? DEFAULT_STYLE
  const isCompact = heightPx < 40

  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute left-[3px] right-[3px] cursor-pointer overflow-hidden rounded-md px-1.5 py-0.5 text-left transition-all hover:-translate-y-px hover:shadow-md"
      style={{
        top: `${topPx}px`,
        height: `${Math.max(heightPx, 18)}px`,
        backgroundColor: palette.bg,
        borderWidth: hasConflict ? '2px' : '1px',
        borderStyle: 'solid',
        borderColor: hasConflict ? '#e8703a' : palette.border,
        color: palette.text,
        boxShadow: hasConflict
          ? '0 0 0 1px rgba(232, 112, 58, 0.3)'
          : undefined,
        zIndex: 10,
      }}
    >
      {!isCompact && booking.teacher && (
        <div className="truncate text-[10px] leading-tight opacity-70">
          {booking.teacher}
        </div>
      )}
      <div
        className="truncate font-semibold leading-tight"
        style={{ fontSize: isCompact ? '10px' : '11px' }}
      >
        {booking.title}
        {group && (
          <span
            className="ml-1 inline-block size-[6px] rounded-full align-middle"
            style={{ backgroundColor: group.color }}
          />
        )}
      </div>
      {!isCompact && (
        <div className="truncate text-[10px] leading-tight opacity-60">
          {fmt12(booking.start_time)} - {fmt12(booking.end_time)}
        </div>
      )}
    </button>
  )
}
