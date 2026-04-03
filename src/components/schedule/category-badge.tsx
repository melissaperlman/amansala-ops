'use client'

import type { BookingCategory } from '@/lib/types/database'
import { CATEGORIES } from '@/lib/utils/constants'

interface CategoryBadgeProps {
  category: BookingCategory
}

/**
 * Small pill showing the category icon and label with matching color.
 */
export function CategoryBadge({ category }: CategoryBadgeProps) {
  const config = CATEGORIES[category]

  return (
    <span
      className="inline-flex h-5 items-center gap-1 rounded-full px-2 text-[11px] font-medium"
      style={{
        backgroundColor: `${config.color}18`,
        color: config.color,
      }}
    >
      <span>{config.icon}</span>
      {config.label}
    </span>
  )
}
