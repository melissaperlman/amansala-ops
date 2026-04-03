'use client'

import { Button } from '@/components/ui/button'

export function Header() {
  return (
    <header className="flex items-center justify-between border-b border-[#e8e4df] bg-white px-8 py-4">
      {/* Logo + week label */}
      <div className="flex items-baseline gap-4">
        <h1 className="font-heading text-xl font-semibold text-[#1a1a1a]">
          Amansala
        </h1>
        <span className="text-sm text-[#9a9490]">
          Week of {formatCurrentWeek()}
        </span>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-2">
        <Button
          className="rounded-lg bg-[#4a8c5c] px-4 py-2 text-sm font-medium text-white hover:bg-[#3d7a4e]"
        >
          + Add Group Schedule
        </Button>
        <Button
          className="rounded-lg bg-[#5b7fa6] px-4 py-2 text-sm font-medium text-white hover:bg-[#4d6e92]"
        >
          + Add Transport
        </Button>
      </div>
    </header>
  )
}

/** Returns a formatted string like "Mar 30 - Apr 5, 2026" for the current week. */
function formatCurrentWeek(): string {
  const now = new Date()
  const dayOfWeek = now.getDay()
  // Start on Monday
  const monday = new Date(now)
  monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7))
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)

  const fmt = (d: Date) =>
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  const year = sunday.getFullYear()
  return `${fmt(monday)} – ${fmt(sunday)}, ${year}`
}
