'use client'

import { useEffect, useState } from 'react'

interface NowLineProps {
  startHour: number
}

/**
 * Red horizontal line indicating the current time on the day-view grid.
 * Only renders when the current time falls within the grid range.
 * Updates its position every 60 seconds.
 */
export function NowLine({ startHour }: NowLineProps) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  const currentMinutes = now.getHours() * 60 + now.getMinutes()
  const gridStart = startHour * 60 // e.g. 5 * 60 = 300
  const gridEnd = 22 * 60 // 1320

  // Only show if current time is within grid range
  if (currentMinutes < gridStart || currentMinutes > gridEnd) {
    return null
  }

  const topPx = currentMinutes - gridStart

  return (
    <div
      className="pointer-events-none absolute left-0 right-0 z-30"
      style={{ top: `${topPx}px` }}
    >
      {/* Red dot at the left edge */}
      <div
        className="absolute -top-[3px] left-0 size-[8px] rounded-full"
        style={{ backgroundColor: '#e8703a' }}
      />
      {/* Red line spanning the full width */}
      <div
        className="absolute left-[8px] right-0 h-[2px]"
        style={{ backgroundColor: '#e8703a' }}
      />
    </div>
  )
}
