'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const TABS = [
  { label: 'All Retreats', href: '/schedule/retreats' },
  { label: 'By Room & Day', href: '/schedule' },
  { label: 'Day View', href: '/schedule/day-view' },
  { label: 'By Room', href: '/schedule/by-room' },
  { label: 'By Teacher', href: '/schedule/by-teacher' },
  { label: 'By Retreat', href: '/schedule/by-retreat' },
  { label: 'Meals Calendar', href: '/meals' },
  { label: 'Transport', href: '/transport' },
] as const

export function TabNav() {
  const pathname = usePathname()

  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-[#e8e4df] bg-white px-8">
      {TABS.map((tab) => {
        const isActive =
          tab.href === '/schedule'
            ? pathname === '/schedule'
            : pathname.startsWith(tab.href)

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              'relative shrink-0 px-3 py-2.5 text-sm font-medium transition-colors',
              isActive
                ? 'text-[#1a1a1a]'
                : 'text-[#9a9490] hover:text-[#1a1a1a]',
            )}
          >
            {tab.label}
            {/* Active underline */}
            {isActive && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#1a1a1a]" />
            )}
          </Link>
        )
      })}
    </nav>
  )
}
