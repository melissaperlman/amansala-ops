/**
 * migrate-from-sheets.ts
 *
 * Fetches all operational data from the legacy Google Apps Script API
 * and inserts it into Supabase with proper relational mapping.
 *
 * Usage:
 *   npx tsx scripts/migrate-from-sheets.ts
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// ---------------------------------------------------------------------------
// Environment
// ---------------------------------------------------------------------------

function loadEnv(): void {
  const envPath = resolve(__dirname, '..', '.env.local')
  try {
    const content = readFileSync(envPath, 'utf-8')
    for (const line of content.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eqIdx = trimmed.indexOf('=')
      if (eqIdx === -1) continue
      const key = trimmed.slice(0, eqIdx).trim()
      let val = trimmed.slice(eqIdx + 1).trim()
      // Strip surrounding quotes
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1)
      }
      if (!process.env[key]) {
        process.env[key] = val
      }
    }
  } catch {
    // .env.local may not exist; rely on pre-set env vars
  }
}

loadEnv()

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}

const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false },
})

// ---------------------------------------------------------------------------
// Google Apps Script API
// ---------------------------------------------------------------------------

const API_URL =
  'https://script.google.com/macros/s/AKfycbzxMcsr_-kwzRghF7iD2Dgi5AEpYSzs22hqEaG7LACUaThbKshLxVni5Ex2ExJhhc3V1Q/exec'

interface CloudGroup {
  id: string
  label: string
  color: string
  short: string
  pax: number
  lastDay: string | null
  removed?: boolean | string
}

interface CloudBooking {
  id: number
  group_id: string
  day: string
  start: string
  end: string
  title: string
  subtitle: string
  teacher: string
  room: string
  pax: number
  notes: string
  status: string
  category: string
  optional: boolean | string
  price: string
  location: string
  costPP: number
  pricePP: number
  lastEditedBy: string
  lastEditedAt: string
  tourGuide: string
  tourTransport: string
  tourVehicle: string
  tourDriver: string
  tourNotes: string
  tourSignups: number
}

interface CloudTransport {
  group_id: string
  room: string
  fname: string
  lname: string
  flight: string
  date: string
  time: string
  airport: string
  coordinator: string
  driver: string
  rate: number
  note: string
}

interface CloudResponse {
  success: boolean
  error?: string
  data: {
    groups: CloudGroup[]
    bookings: CloudBooking[]
    transport: CloudTransport[]
    tourState: Record<string, unknown>
  }
}

// ---------------------------------------------------------------------------
// Day Mapping: "Sat 21" -> "2026-03-21"
// ---------------------------------------------------------------------------

function buildDayMap(): Record<string, string> {
  const map: Record<string, string> = {}
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const start = new Date(2026, 2, 15) // March 15, 2026
  const end = new Date(2026, 8, 30)   // September 30, 2026

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const key = `${dayNames[d.getDay()]} ${d.getDate()}`
    const iso = d.toISOString().slice(0, 10)
    // Only store the first occurrence for each key within a month context.
    // The original HTML uses the same key scheme; later months with the same
    // "day number" will overwrite, but the cloud data only spans one season,
    // so we handle collisions by keeping ALL mappings (last-write-wins is fine
    // since the cloud API returns bookings from the active season).
    map[key] = iso
  }
  return map
}

/**
 * Resolve a "DayAbbr DD" key to an ISO date string.
 *
 * Because the key format is ambiguous across months (e.g. "Mon 16" could be
 * March 16 or June 16), we build the full map and accept last-write-wins.
 * For the March 15-27 primary season this is unambiguous.
 *
 * The cloud API stores the day key exactly as the HTML had it, so this works
 * for all bookings that were created within the app.
 */
const DAY_MAP = buildDayMap()

function resolveDate(dayKey: string): string {
  const mapped = DAY_MAP[dayKey]
  if (mapped) return mapped

  // Fallback: try to parse "DayAbbr DD" manually within March 2026
  const match = dayKey.match(/^\w{3}\s+(\d{1,2})$/)
  if (match) {
    const dayNum = parseInt(match[1], 10)
    // Assume March 2026 for the primary retreat window
    return `2026-03-${String(dayNum).padStart(2, '0')}`
  }

  console.warn(`  [warn] Could not resolve day key "${dayKey}", using 2026-03-01 as fallback`)
  return '2026-03-01'
}

// ---------------------------------------------------------------------------
// Time helpers
// ---------------------------------------------------------------------------

/** Ensure "HH:MM" becomes "HH:MM:00" for Supabase time columns. */
function toTimeTz(t: string): string {
  if (!t) return '00:00:00'
  const cleaned = t.replace(/[^\d:]/g, '')
  const parts = cleaned.split(':')
  if (parts.length === 2) return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}:00`
  if (parts.length === 3) return cleaned
  return '00:00:00'
}

/** Fix malformed times the same way the HTML's fixTime does. */
function fixTime(raw: string | null | undefined): string {
  if (!raw) return '00:00'
  const s = String(raw).trim()
  // Already HH:MM or H:MM
  if (/^\d{1,2}:\d{2}$/.test(s)) return s
  // Single number -> assume hour
  if (/^\d{1,2}$/.test(s)) return `${s.padStart(2, '0')}:00`
  return s
}

// ---------------------------------------------------------------------------
// Migration Steps
// ---------------------------------------------------------------------------

async function fetchCloudData(): Promise<CloudResponse['data']> {
  console.log('Fetching from Google Sheets...')
  const resp = await fetch(`${API_URL}?action=roomSchedule&_t=${Date.now()}`)
  const json = (await resp.json()) as CloudResponse

  if (!json.success) {
    throw new Error(`API error: ${json.error ?? 'unknown'}`)
  }

  console.log(`  Received: ${json.data.groups?.length ?? 0} groups, ${json.data.bookings?.length ?? 0} bookings, ${json.data.transport?.length ?? 0} transport entries`)
  return json.data
}

// -- Groups ------------------------------------------------------------------

interface GroupInsert {
  slug: string
  label: string
  short_name: string
  color: string
  pax: number
  arrival_date: string | null
  departure_date: string | null
  is_archived: boolean
}

async function insertGroups(
  groups: CloudGroup[],
  allBookings: CloudBooking[],
): Promise<Record<string, string>> {
  const slugToUuid: Record<string, string> = {}

  // Filter out 'all' and removed groups
  const toInsert = groups.filter((g) => {
    if (g.id === 'all') return false
    if (g.removed === true || g.removed === 'true') return false
    return true
  })

  console.log(`Inserting ${toInsert.length} groups...`)

  for (const g of toInsert) {
    const slug = g.id

    // Derive arrival_date from the earliest booking for this group
    const groupBookings = allBookings.filter((b) => b.group_id === slug)
    const dates = groupBookings.map((b) => resolveDate(b.day)).sort()
    const arrivalDate = dates[0] ?? null

    // Derive departure_date from lastDay field
    const departureDate = g.lastDay ? resolveDate(g.lastDay) : (dates[dates.length - 1] ?? null)

    const row: GroupInsert = {
      slug,
      label: g.label,
      short_name: g.short || g.label,
      color: g.color || '#9a9490',
      pax: g.pax || 0,
      arrival_date: arrivalDate,
      departure_date: departureDate,
      is_archived: false,
    }

    // Upsert by slug for idempotency
    const { data, error } = await supabase
      .from('groups')
      .upsert(row, { onConflict: 'slug' })
      .select('id')
      .single()

    if (error) {
      console.error(`  [error] Group "${slug}": ${error.message}`)
      continue
    }

    slugToUuid[slug] = data.id
    console.log(`  Group "${slug}" -> ${data.id}`)
  }

  return slugToUuid
}

// -- Bookings ----------------------------------------------------------------

interface BookingInsert {
  legacy_id: number
  group_id: string | null
  date: string
  start_time: string
  end_time: string
  title: string
  subtitle: string
  teacher: string
  room: string
  pax: number
  notes: string
  status: string
  category: string
  is_optional: boolean
  price: string
  cost_pp: number
  price_pp: number
  location: string
  updated_by: string | null
  version: number
}

async function insertBookings(
  bookings: CloudBooking[],
  slugToUuid: Record<string, string>,
): Promise<Record<number, string>> {
  // Deduplicate by legacy id
  const seen = new Set<number>()
  const unique = bookings.filter((b) => {
    if (seen.has(b.id)) return false
    seen.add(b.id)
    return true
  })

  console.log(`Inserting ${unique.length} bookings (${bookings.length - unique.length} duplicates skipped)...`)

  const legacyToUuid: Record<number, string> = {}
  let inserted = 0
  let skipped = 0

  // Batch in groups of 50 for performance
  for (let i = 0; i < unique.length; i += 50) {
    const batch = unique.slice(i, i + 50)

    const rows: BookingInsert[] = batch.map((b) => {
      const groupSlug = b.group_id || 'all'
      const groupId = groupSlug === 'all' ? null : (slugToUuid[groupSlug] ?? null)

      if (groupSlug !== 'all' && !groupId) {
        console.warn(`  [warn] Booking ${b.id} references unknown group "${groupSlug}", setting group_id to null`)
      }

      return {
        legacy_id: b.id,
        group_id: groupId,
        date: resolveDate(b.day),
        start_time: toTimeTz(fixTime(b.start)),
        end_time: toTimeTz(fixTime(b.end)),
        title: b.title || '',
        subtitle: b.subtitle || '',
        teacher: b.teacher || '',
        room: b.room || '',
        pax: b.pax || 0,
        notes: b.notes || '',
        status: b.status || 'confirmed',
        category: b.category || 'classes',
        is_optional: b.optional === true || b.optional === 'true',
        price: b.price || '',
        cost_pp: Number(b.costPP) || 0,
        price_pp: Number(b.pricePP) || 0,
        location: b.location || '',
        updated_by: b.lastEditedBy || null,
        version: 1,
      }
    })

    // Upsert by legacy_id for idempotency
    const { data, error } = await supabase
      .from('bookings')
      .upsert(rows, { onConflict: 'legacy_id' })
      .select('id, legacy_id')

    if (error) {
      console.error(`  [error] Booking batch ${i}-${i + batch.length}: ${error.message}`)
      skipped += batch.length
      continue
    }

    if (data) {
      for (const row of data) {
        if (row.legacy_id != null) {
          legacyToUuid[row.legacy_id] = row.id
        }
      }
      inserted += data.length
    }
  }

  console.log(`  Inserted ${inserted} bookings, skipped ${skipped}`)
  return legacyToUuid
}

// -- Dietary Profiles --------------------------------------------------------

interface DietaryInsert {
  group_id: string
  vegans: number
  vegetarians: number
  gluten_free: number
  allergies_text: string
}

/** Hardcoded dietary state from the original HTML (also present in cloud tourState). */
const HARDCODED_DIETARY: Record<string, { vegans: number; vegetarians: number; glutenFree: number; allergies: string }> = {
  meghan:   { vegans: 0, vegetarians: 0, glutenFree: 0, allergies: '' },
  iamwoman: { vegans: 0, vegetarians: 0, glutenFree: 0, allergies: '' },
  sam:      { vegans: 0, vegetarians: 0, glutenFree: 0, allergies: '' },
  gudrun:   { vegans: 0, vegetarians: 0, glutenFree: 0, allergies: 'Roxana Mercado-Ryan: Celiac (GF), Michael Perlstein: Lactose intolerant, Andrea Elkort: Gluten intolerant, Rashika Silma: Gluten, Jessica Walsh: Dairy Free' },
}

async function insertDietaryProfiles(
  slugToUuid: Record<string, string>,
): Promise<void> {
  const rows: DietaryInsert[] = []

  for (const [slug, profile] of Object.entries(HARDCODED_DIETARY)) {
    const groupId = slugToUuid[slug]
    if (!groupId) {
      console.warn(`  [warn] Dietary profile for "${slug}" skipped: no matching group UUID`)
      continue
    }
    rows.push({
      group_id: groupId,
      vegans: profile.vegans,
      vegetarians: profile.vegetarians,
      gluten_free: profile.glutenFree,
      allergies_text: profile.allergies,
    })
  }

  if (rows.length === 0) {
    console.log('No dietary profiles to insert.')
    return
  }

  console.log(`Inserting ${rows.length} dietary profiles...`)

  // Upsert by group_id for idempotency
  const { error } = await supabase
    .from('dietary_profiles')
    .upsert(rows, { onConflict: 'group_id' })

  if (error) {
    console.error(`  [error] Dietary profiles: ${error.message}`)
  } else {
    console.log(`  Inserted ${rows.length} dietary profiles`)
  }
}

// -- Transport Arrivals ------------------------------------------------------

interface TransportInsert {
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

/** Parse transport date "15/3/2026" -> "2026-03-15" */
function parseTransportDate(raw: string): string {
  if (!raw) return '2026-03-15'
  // Format: DD/M/YYYY or D/M/YYYY
  const parts = raw.split('/')
  if (parts.length === 3) {
    const day = parts[0].padStart(2, '0')
    const month = parts[1].padStart(2, '0')
    const year = parts[2]
    return `${year}-${month}-${day}`
  }
  return raw
}

/** Parse transport time "6:13 AM" -> "06:13:00" or null */
function parseTransportTime(raw: string): string | null {
  if (!raw) return null
  const match = raw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i)
  if (!match) return null
  let hours = parseInt(match[1], 10)
  const mins = match[2]
  const ampm = match[3]?.toUpperCase()
  if (ampm === 'PM' && hours < 12) hours += 12
  if (ampm === 'AM' && hours === 12) hours = 0
  return `${String(hours).padStart(2, '0')}:${mins}:00`
}

async function insertTransport(
  transport: CloudTransport[],
  slugToUuid: Record<string, string>,
): Promise<void> {
  if (!transport || transport.length === 0) {
    console.log('No transport data to insert.')
    return
  }

  // Deduplicate by group + name + date
  const dedupSet = new Set<string>()
  const unique = transport.filter((t) => {
    const key = [t.group_id, t.fname, t.lname, t.date].join('|')
    if (dedupSet.has(key)) return false
    dedupSet.add(key)
    return true
  })

  console.log(`Inserting ${unique.length} transport arrivals (${transport.length - unique.length} duplicates skipped)...`)

  const rows: TransportInsert[] = []

  for (const t of unique) {
    const groupId = slugToUuid[t.group_id]
    if (!groupId) {
      console.warn(`  [warn] Transport for "${t.fname} ${t.lname}" skipped: no group UUID for "${t.group_id}"`)
      continue
    }
    rows.push({
      group_id: groupId,
      first_name: t.fname || '',
      last_name: t.lname || '',
      room: t.room || '',
      flight: t.flight || '',
      date: parseTransportDate(t.date),
      time: parseTransportTime(t.time),
      airport: t.airport || '',
      coordinator: t.coordinator || '',
      driver: t.driver || '',
      rate: Number(t.rate) || 0,
      notes: t.note || '',
    })
  }

  // Batch insert in groups of 50
  let inserted = 0
  for (let i = 0; i < rows.length; i += 50) {
    const batch = rows.slice(i, i + 50)
    const { error, count } = await supabase
      .from('transport_arrivals')
      .upsert(batch, {
        // Deduplicate on the natural key
        onConflict: 'group_id,first_name,last_name,date',
      })

    if (error) {
      console.error(`  [error] Transport batch ${i}-${i + batch.length}: ${error.message}`)
    } else {
      inserted += count ?? batch.length
    }
  }

  console.log(`  Inserted ${inserted} transport arrivals`)
}

// -- Tour Details & Signups --------------------------------------------------

/**
 * The cloud tourState is a flat object with keys like:
 *   "tour-09:00-grandecentote"  -> { signups, guide, transport, vehicle, driver, extraNotes }
 *   "tour-09:00-grandecentote__meghan" -> { signups: 4 }
 *
 * We need to:
 * 1. Parse the base key to find the matching booking (by start_time + title match)
 * 2. Insert tour_details from the base entry
 * 3. Insert tour_signups from the "__groupSlug" entries
 */

interface TourStateEntry {
  signups?: number
  guide?: string
  transport?: string | boolean
  vehicle?: string
  driver?: string
  extraNotes?: string
}

function normalizeTourTitle(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '')
}

async function insertTourData(
  tourState: Record<string, unknown>,
  legacyToUuid: Record<number, string>,
  slugToUuid: Record<string, string>,
  allBookings: CloudBooking[],
): Promise<void> {
  if (!tourState || Object.keys(tourState).length === 0) {
    console.log('No tour state data to insert.')
    return
  }

  console.log(`Processing tour state (${Object.keys(tourState).length} keys)...`)

  // Build a lookup: "HH:MM|normalizedTitle" -> booking UUID
  // We need to match tour keys to bookings. Tour bookings have category='tours'.
  const tourBookings = allBookings.filter((b) => b.category === 'tours')
  const bookingLookup = new Map<string, { legacyId: number; uuid: string }>()

  for (const b of tourBookings) {
    const uuid = legacyToUuid[b.id]
    if (!uuid) continue
    const time = fixTime(b.start)
    const normTitle = normalizeTourTitle(b.title)
    const lookupKey = `${time}|${normTitle}`
    bookingLookup.set(lookupKey, { legacyId: b.id, uuid })
  }

  // Separate base entries from group signup entries
  const baseEntries: Array<{ key: string; time: string; titleSlug: string; entry: TourStateEntry }> = []
  const signupEntries: Array<{ time: string; titleSlug: string; groupSlug: string; signups: number }> = []

  for (const [key, value] of Object.entries(tourState)) {
    const entry = value as TourStateEntry

    // Check if this is a group signup entry (contains "__")
    if (key.includes('__')) {
      const [baseKey, groupSlug] = key.split('__')
      const match = baseKey.match(/^tour-(\d{1,2}:\d{2})-(.+)$/)
      if (match && groupSlug) {
        signupEntries.push({
          time: match[1],
          titleSlug: match[2],
          groupSlug,
          signups: entry.signups ?? 0,
        })
      }
      continue
    }

    // Base tour entry: "tour-09:00-grandecentote"
    const match = key.match(/^tour-(\d{1,2}:\d{2})-(.+)$/)
    if (match) {
      baseEntries.push({
        key,
        time: match[1],
        titleSlug: match[2],
        entry,
      })
    }
  }

  // Find matching bookings for base entries
  function findBookingUuid(time: string, titleSlug: string): string | undefined {
    // Try exact match first
    const normSlug = titleSlug.toLowerCase()
    for (const [lookupKey, val] of bookingLookup.entries()) {
      const [bTime, bTitle] = lookupKey.split('|')
      if (bTime === time && bTitle.includes(normSlug)) {
        return val.uuid
      }
    }
    // Try partial match
    for (const [lookupKey, val] of bookingLookup.entries()) {
      const [, bTitle] = lookupKey.split('|')
      if (bTitle.includes(normSlug)) {
        return val.uuid
      }
    }
    return undefined
  }

  // Insert tour_details
  let detailsInserted = 0
  for (const { time, titleSlug, entry } of baseEntries) {
    const bookingId = findBookingUuid(time, titleSlug)
    if (!bookingId) {
      console.warn(`  [warn] Tour detail "${time}-${titleSlug}" has no matching booking, skipping`)
      continue
    }

    const transportType =
      entry.transport === true || entry.transport === 'ours'
        ? 'ours'
        : entry.transport === 'miguel'
          ? 'miguel'
          : 'none'

    const { error } = await supabase
      .from('tour_details')
      .upsert(
        {
          booking_id: bookingId,
          guide: entry.guide || '',
          transport_type: transportType,
          vehicle: entry.vehicle || '',
          driver: entry.driver || '',
          extra_notes: entry.extraNotes || '',
        },
        { onConflict: 'booking_id' },
      )

    if (error) {
      console.error(`  [error] Tour detail for booking ${bookingId}: ${error.message}`)
    } else {
      detailsInserted++
    }
  }

  console.log(`  Inserted ${detailsInserted} tour details`)

  // Insert tour_signups
  let signupsInserted = 0
  for (const { time, titleSlug, groupSlug, signups } of signupEntries) {
    if (signups === 0) continue

    const bookingId = findBookingUuid(time, titleSlug)
    if (!bookingId) {
      console.warn(`  [warn] Tour signup "${time}-${titleSlug}__${groupSlug}" has no matching booking, skipping`)
      continue
    }

    const groupId = slugToUuid[groupSlug]
    if (!groupId) {
      console.warn(`  [warn] Tour signup for group "${groupSlug}" has no UUID, skipping`)
      continue
    }

    const { error } = await supabase
      .from('tour_signups')
      .upsert(
        {
          booking_id: bookingId,
          group_id: groupId,
          signups,
        },
        { onConflict: 'booking_id,group_id' },
      )

    if (error) {
      console.error(`  [error] Tour signup booking=${bookingId} group=${groupSlug}: ${error.message}`)
    } else {
      signupsInserted++
    }
  }

  console.log(`  Inserted ${signupsInserted} tour signups`)
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  console.log('=== Amansala Ops: Migrate from Google Sheets ===\n')

  // 1. Fetch cloud data
  const data = await fetchCloudData()

  if (!data.groups?.length && !data.bookings?.length) {
    console.log('Cloud returned no data. Nothing to migrate.')
    return
  }

  // 2. Insert groups (skip 'all')
  const slugToUuid = await insertGroups(data.groups || [], data.bookings || [])
  console.log(`  Mapped ${Object.keys(slugToUuid).length} group slugs to UUIDs\n`)

  // 3. Insert bookings
  const legacyToUuid = await insertBookings(data.bookings || [], slugToUuid)
  console.log(`  Mapped ${Object.keys(legacyToUuid).length} legacy IDs to UUIDs\n`)

  // 4. Insert dietary profiles
  await insertDietaryProfiles(slugToUuid)
  console.log()

  // 5. Insert transport arrivals
  await insertTransport(data.transport || [], slugToUuid)
  console.log()

  // 6. Insert tour details & signups
  await insertTourData(
    (data.tourState as Record<string, unknown>) || {},
    legacyToUuid,
    slugToUuid,
    data.bookings || [],
  )

  console.log('\n=== Migration complete ===')
}

main().catch((err) => {
  console.error('Migration failed:', err)
  process.exit(1)
})
