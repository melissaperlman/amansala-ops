/**
 * Color helper functions for bookings, rooms, teachers, and cost badges.
 */

import {
  TOUR_CONFIG,
  TEACHER_COLORS,
  ROOM_COLORS,
  ROOM_TEXT_COLORS,
} from './constants'

/** Default fallback colors when no match is found. */
const DEFAULT_TEACHER_COLOR = '#94a3b8' // slate-400
const DEFAULT_ROOM_BG = '#f1f5f9' // slate-100
const DEFAULT_ROOM_TEXT = '#334155' // slate-700

/**
 * Match a booking title against known tour configurations.
 * Returns the matching TOUR_CONFIG entry or undefined.
 */
export function matchTourConfig(title: string) {
  const lower = title.toLowerCase()
  for (const [, config] of Object.entries(TOUR_CONFIG)) {
    if (lower.includes(config.label.toLowerCase()) || lower.includes(config.key)) {
      return config
    }
  }
  return undefined
}

/**
 * Return a cost-tier class name based on the peso amount.
 * Useful for coloring price badges in the schedule.
 */
export function costPillClass(pesos: number): string {
  if (pesos === 0) return 'cost-free'
  if (pesos <= 300) return 'cost-low'
  if (pesos <= 600) return 'cost-mid'
  return 'cost-high'
}

/**
 * Look up the accent color for a teacher name.
 * Falls back to a neutral slate if the name is not in the map.
 */
export function getTeacherColor(name: string): string {
  return TEACHER_COLORS[name] ?? DEFAULT_TEACHER_COLOR
}

/**
 * Look up the background color for a room.
 * Falls back to a neutral slate if the room is not in the map.
 */
export function getRoomColor(room: string): string {
  return ROOM_COLORS[room] ?? DEFAULT_ROOM_BG
}

/**
 * Look up the text color for a room.
 * Falls back to a neutral dark slate if the room is not in the map.
 */
export function getRoomTextColor(room: string): string {
  return ROOM_TEXT_COLORS[room] ?? DEFAULT_ROOM_TEXT
}
