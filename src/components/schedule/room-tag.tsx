'use client'

import { ROOM_COLORS, ROOM_TEXT_COLORS } from '@/lib/utils/constants'
import { cn } from '@/lib/utils'

interface RoomTagProps {
  room: string
  size?: 'sm' | 'md'
}

/**
 * Room badge pill with colored background from ROOM_COLORS.
 * Unassigned or empty rooms render with a dashed border and italic text.
 */
export function RoomTag({ room, size = 'sm' }: RoomTagProps) {
  const isUnassigned = !room || room.toLowerCase() === 'unassigned'

  if (isUnassigned) {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-full border border-dashed border-[#c8c3bc] px-2 font-medium italic text-[#8a8278]',
          size === 'sm' ? 'h-5 text-[11px]' : 'h-6 text-xs'
        )}
      >
        Unassigned
      </span>
    )
  }

  const bg = ROOM_COLORS[room] ?? '#f1f5f9'
  const text = ROOM_TEXT_COLORS[room] ?? '#334155'

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 font-medium',
        size === 'sm' ? 'h-5 text-[11px]' : 'h-6 text-xs'
      )}
      style={{ backgroundColor: bg, color: text }}
    >
      {room}
    </span>
  )
}
