export const runtime = 'nodejs'

interface ParsedArrival {
  firstName: string
  lastName: string
  room: string
  flight: string
  date: string
  time: string
  airport: string
  driver: string
  rate: number
  notes: string
}

/**
 * Expected columns (tab or comma separated):
 * First Name, Last Name, Room, Flight, Date, Time, Airport, Driver, Rate, Notes
 */
const COLUMN_MAP: Record<string, keyof ParsedArrival> = {
  'first name': 'firstName',
  'first': 'firstName',
  'firstname': 'firstName',
  'last name': 'lastName',
  'last': 'lastName',
  'lastname': 'lastName',
  'room': 'room',
  'flight': 'flight',
  'flight #': 'flight',
  'flight number': 'flight',
  'date': 'date',
  'arrival date': 'date',
  'time': 'time',
  'arrival time': 'time',
  'airport': 'airport',
  'driver': 'driver',
  'rate': 'rate',
  'price': 'rate',
  'notes': 'notes',
  'note': 'notes',
  'comments': 'notes',
}

function detectDelimiter(line: string): string {
  const tabCount = (line.match(/\t/g) ?? []).length
  const commaCount = (line.match(/,/g) ?? []).length
  return tabCount >= commaCount ? '\t' : ','
}

function parseValue(key: keyof ParsedArrival, value: string): string | number {
  const trimmed = value.trim()
  if (key === 'rate') {
    const num = parseFloat(trimmed.replace(/[^0-9.]/g, ''))
    return isNaN(num) ? 0 : num
  }
  return trimmed
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { text } = body as { text: string; groupId?: string }

    if (!text || typeof text !== 'string') {
      return Response.json(
        { error: 'Missing or invalid "text" field' },
        { status: 400 },
      )
    }

    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0)

    if (lines.length < 2) {
      return Response.json(
        { error: 'Need at least a header row and one data row' },
        { status: 400 },
      )
    }

    const delimiter = detectDelimiter(lines[0])
    const headers = lines[0].split(delimiter).map((h) => h.trim().toLowerCase())

    // Map header indices to field names
    const columnIndices: Array<{ index: number; field: keyof ParsedArrival }> =
      []
    for (let i = 0; i < headers.length; i++) {
      const mapped = COLUMN_MAP[headers[i]]
      if (mapped) {
        columnIndices.push({ index: i, field: mapped })
      }
    }

    if (columnIndices.length === 0) {
      // Fallback: assume positional order
      const positionalFields: Array<keyof ParsedArrival> = [
        'firstName',
        'lastName',
        'room',
        'flight',
        'date',
        'time',
        'airport',
        'driver',
        'rate',
        'notes',
      ]
      for (let i = 0; i < Math.min(headers.length, positionalFields.length); i++) {
        columnIndices.push({ index: i, field: positionalFields[i] })
      }
    }

    const arrivals: ParsedArrival[] = []

    for (let i = 1; i < lines.length; i++) {
      const cells = lines[i].split(delimiter)
      const arrival: ParsedArrival = {
        firstName: '',
        lastName: '',
        room: '',
        flight: '',
        date: '',
        time: '',
        airport: 'CUN',
        driver: '',
        rate: 0,
        notes: '',
      }

      for (const { index, field } of columnIndices) {
        if (index < cells.length) {
          const val = parseValue(field, cells[index])
          ;(arrival as unknown as Record<string, string | number>)[field] = val
        }
      }

      // Skip rows where both name fields are empty
      if (arrival.firstName || arrival.lastName) {
        arrivals.push(arrival)
      }
    }

    return Response.json({ arrivals })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('parse-transport error:', message)
    return Response.json({ error: message }, { status: 500 })
  }
}
