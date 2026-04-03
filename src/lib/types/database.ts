/**
 * Hand-written database types for Amansala Ops.
 * These will be replaced by `supabase gen types typescript` once the schema is stable.
 */

export type BookingStatus = 'confirmed' | 'requested' | 'conflict'
export type BookingCategory = 'classes' | 'meals' | 'tours' | 'soul'

export interface Group {
  id: string
  slug: string
  label: string
  short_name: string
  color: string
  pax: number
  arrival_date: string | null
  departure_date: string | null
  is_archived: boolean
  created_at: string
  updated_at: string
}

export interface Booking {
  id: string
  legacy_id: number | null
  group_id: string | null // NULL = shared/all groups
  date: string // ISO date "2026-03-21"
  start_time: string // "09:00:00"
  end_time: string // "10:30:00"
  title: string
  subtitle: string
  teacher: string
  room: string
  pax: number
  notes: string
  status: BookingStatus
  category: BookingCategory
  is_optional: boolean
  price: string
  cost_pp: number
  price_pp: number
  location: string
  updated_by: string | null
  updated_at: string
  version: number
}

export interface TourDetails {
  id: string
  booking_id: string
  guide: string
  transport_type: string // 'none' | 'ours' | 'miguel'
  vehicle: string
  driver: string
  extra_notes: string
}

export interface TourSignup {
  id: string
  booking_id: string
  group_id: string
  signups: number
}

export interface DietaryProfile {
  id: string
  group_id: string
  vegans: number
  vegetarians: number
  gluten_free: number
  allergies_text: string
}

export interface TransportArrival {
  id: string
  group_id: string
  first_name: string
  last_name: string
  room: string
  flight: string
  date: string
  time: string | null
  airport: string
  coordinator: string
  driver: string
  rate: number
  notes: string
}

export interface StaffProfile {
  id: string
  display_name: string
  role: 'admin' | 'editor' | 'viewer'
}

/** Booking with its associated group joined. */
export interface BookingWithGroup extends Booking {
  group?: Group | null
}
