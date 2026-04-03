'use client'

import { useFilters } from '@/providers/filter-provider'
import { CATEGORIES, CATEGORY_ORDER } from '@/lib/utils/constants'
import { cn } from '@/lib/utils'

const ALL_CATEGORY = { key: null, label: 'All', icon: '🗓', color: '#1a1a1a' } as const

export function CategoryTabs() {
  const { category, setCategory } = useFilters()

  const items = [
    ALL_CATEGORY,
    ...CATEGORY_ORDER.map((key) => ({
      key: key as string,
      ...CATEGORIES[key],
    })),
  ]

  return (
    <div className="flex items-center gap-2 border-b border-[#e8e4df] bg-white px-8 py-2">
      {items.map((item) => {
        const isActive = category === item.key

        return (
          <button
            key={item.key ?? 'all'}
            onClick={() => setCategory(item.key)}
            className={cn(
              'flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all',
              isActive
                ? 'text-white shadow-sm'
                : 'bg-white text-[#6b6560] hover:bg-[#f0ebe5]',
            )}
            style={
              isActive
                ? { backgroundColor: item.color }
                : undefined
            }
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        )
      })}
    </div>
  )
}
