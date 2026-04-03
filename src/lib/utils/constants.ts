/**
 * Shared constants for Amansala Ops -- rooms, colors, teachers, categories.
 * Ported from the original static HTML schedule builder.
 */

export const ROOMS = ['Heaven', 'Chica', 'BF', 'Grande', 'Sky', 'Beach'] as const
export type RoomName = (typeof ROOMS)[number]

export const ROOM_COLORS: Record<string, string> = {
  Heaven: '#bde0f5',
  Chica: '#f5b8c8',
  BF: '#f5c842',
  Grande: '#a8d8a8',
  Sky: '#c5b8d4',
  Beach: '#f0ebe5',
}

export const ROOM_TEXT_COLORS: Record<string, string> = {
  Heaven: '#0c3a5a',
  Chica: '#8a1a30',
  BF: '#6b4a00',
  Grande: '#1a4a28',
  Sky: '#3a2a6a',
  Beach: '#5a4a3a',
}

export const TEACHER_COLORS: Record<string, string> = {
  'Meghan Kinsey': '#e8a5b0',
  'Sam Applebee': '#4a8c5c',
  'I Am Woman': '#a8c5da',
  Melissa: '#c47d3e',
  Gudrun: '#2e86ab',
  Alyssa: '#45b7a0',
  'Gudrun & Alyssa': '#2e86ab',
}

export const CATEGORIES = {
  classes: { label: 'Classes', icon: '🧘', color: '#5b7fa6' },
  meals: { label: 'Meals', icon: '🍽', color: '#b07340' },
  tours: { label: 'Tours', icon: '🗺', color: '#4a8c5c' },
  soul: { label: 'Soul Services', icon: '✨', color: '#8a5ba6' },
} as const

export const CATEGORY_ORDER = ['classes', 'tours', 'meals', 'soul'] as const

export const TOUR_CONFIG = {
  cenote: { key: 'cenote', label: 'Grande Cenote', pesosPerPerson: 400, transport: false },
  mangroves: { key: 'mangroves', label: 'Mangroves Tour', pesosPerPerson: 0, transport: true },
  ruins: { key: 'ruins', label: 'Tulum Ruins', pesosPerPerson: 450, transport: false },
} as const

export const GROUP_PALETTE = [
  '#8b5cf6',
  '#e8a5b0',
  '#5b7fa6',
  '#4a8c5c',
  '#2e86ab',
  '#c47d3e',
  '#45b7a0',
  '#e06666',
  '#6d9eeb',
  '#93c47d',
]

export const CORE_TEACHERS = ['Yolanda', 'Kun', 'Sergio', 'Fernando']
