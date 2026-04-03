/**
 * Time formatting and comparison utilities for schedule display.
 * All functions handle both 24-hour ("14:30") and 12-hour ("2:30 PM") inputs.
 */

/**
 * Convert a time string to total minutes since midnight.
 * Accepts "HH:MM", "HH:MM:SS", "H:MM AM/PM", or "HH:MM AM/PM".
 */
export function timeToMin(time: string): number {
  const trimmed = time.trim()
  const ampmMatch = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i)

  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10)
    const minutes = parseInt(ampmMatch[2], 10)
    const period = ampmMatch[4].toUpperCase()

    if (period === 'AM' && hours === 12) hours = 0
    if (period === 'PM' && hours !== 12) hours += 12

    return hours * 60 + minutes
  }

  // 24-hour format: "HH:MM" or "HH:MM:SS"
  const parts = trimmed.split(':')
  return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10)
}

/**
 * Convert a 24-hour time string ("14:30" or "14:30:00") to 12-hour format ("2:30 PM").
 */
export function fmt12(time: string): string {
  const totalMin = timeToMin(time)
  let hours = Math.floor(totalMin / 60)
  const minutes = totalMin % 60
  const period = hours >= 12 ? 'PM' : 'AM'

  if (hours === 0) hours = 12
  else if (hours > 12) hours -= 12

  return `${hours}:${minutes.toString().padStart(2, '0')} ${period}`
}

/**
 * Calculate a human-readable duration string from start and end times.
 * Returns e.g. "2h 30m", "1h", or "45m".
 */
export function dur(start: string, end: string): string {
  const diff = timeToMin(end) - timeToMin(start)
  if (diff <= 0) return ''

  const h = Math.floor(diff / 60)
  const m = diff % 60

  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

/**
 * Compare two time strings for sorting. Returns negative if a < b, etc.
 */
export function cmpTime(a: string, b: string): number {
  return timeToMin(a) - timeToMin(b)
}

/**
 * Format an ISO date string to a long human-readable form.
 * "2026-03-23" -> "Monday, March 23"
 */
export function formatDate(iso: string): string {
  const date = new Date(iso + 'T12:00:00') // noon to avoid timezone shifts
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * Format an ISO date string to a short day label.
 * "2026-03-23" -> "Mon 23"
 */
export function formatDayShort(iso: string): string {
  const date = new Date(iso + 'T12:00:00')
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' })
  const day = date.getDate()
  return `${weekday} ${day}`
}

/**
 * Combine start and end times into a formatted range.
 * ("09:00:00", "10:30:00") -> "9:00 AM - 10:30 AM"
 */
export function formatTimeRange(start: string, end: string): string {
  return `${fmt12(start)} \u2013 ${fmt12(end)}`
}
