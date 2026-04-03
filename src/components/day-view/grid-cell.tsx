'use client'

interface GridCellProps {
  room: string
  hour: number
  onClick: () => void
}

/**
 * An empty cell in the time-grid. Clicking it opens the booking modal
 * pre-filled with the corresponding room and hour.
 */
export function GridCell({ room, hour, onClick }: GridCellProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Add booking at ${hour}:00 in ${room}`}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick()
        }
      }}
      className="h-[60px] cursor-pointer border-b border-r border-[#e8e4df]/60 transition-colors hover:bg-[#f5f0eb]/50"
    />
  )
}
