'use client'

import { getTeacherColor } from '@/lib/utils/colors'
import { cn } from '@/lib/utils'

interface TeacherChipProps {
  name: string
}

/**
 * Teacher name chip -- rounded pill with the teacher's name.
 * Uses TEACHER_COLORS for known teachers, neutral gray otherwise.
 */
export function TeacherChip({ name }: TeacherChipProps) {
  if (!name) return null

  const accent = getTeacherColor(name)

  return (
    <span
      className={cn(
        'inline-flex h-5 items-center rounded-full px-2 text-[11px] font-medium'
      )}
      style={{
        backgroundColor: `${accent}25`,
        color: accent,
      }}
    >
      {name}
    </span>
  )
}
