import Anthropic from '@anthropic-ai/sdk'

export const runtime = 'nodejs'

interface ParsedBooking {
  title: string
  subtitle: string
  teacher: string
  day: string
  room: string
  start: string
  end: string
  pax: number
  notes: string
  status: 'confirmed' | 'requested'
  category: 'classes' | 'meals' | 'tours' | 'soul'
  optional: boolean
  price: string
}

const SYSTEM_PROMPT = `You are a retreat schedule parser for Amansala Eco Resort in Tulum, Mexico.

Parse the pasted schedule text and return a JSON array of bookings. Extract every activity, class, meal, tour, and soul service.

For each booking, return an object with these fields:
- title: string — the activity name (e.g. "Vinyasa Flow", "Breakfast", "Cenote Tour", "Sound Healing")
- subtitle: string — additional description if any, otherwise empty string
- teacher: string — instructor/guide name if mentioned, otherwise empty string
- day: string — the day in format "Mon 23" (3-letter weekday + space + day number). Infer from context.
- room: string — map to one of: Heaven, Chica, BF, Grande, Sky, Beach. If unclear, use empty string.
- start: string — start time in 24h format "HH:MM"
- end: string — end time in 24h format "HH:MM". If not explicit, estimate based on activity type (classes ~90min, meals ~60min, tours ~3h, soul ~60min).
- pax: number — number of participants if mentioned, otherwise 0
- notes: string — any extra notes, otherwise empty string
- status: "confirmed" or "requested" — default to "confirmed" unless text indicates pending/TBD
- category: one of "classes", "meals", "tours", "soul"
  - classes: yoga, meditation, pilates, fitness, workshops
  - meals: breakfast, lunch, dinner, snacks, cacao ceremony (if food-focused)
  - tours: cenote, ruins, mangroves, bike tour, any off-site excursion
  - soul: sound healing, temazcal, massage, reiki, cacao ceremony (if spiritual), breathwork
- optional: boolean — true if marked as optional or "opt.", otherwise false
- price: string — price if mentioned (e.g. "$50 USD"), otherwise empty string

Rules:
- Use 24h time format (e.g. "07:00", "14:30", "18:00")
- Room name mapping: "heaven" -> "Heaven", "chica" -> "Chica", "bf"/"big flat" -> "BF", "grande" -> "Grande", "sky"/"sky deck" -> "Sky", "beach" -> "Beach"
- If the group name is mentioned, ignore it (it will be provided separately)
- Return ONLY a valid JSON array, no markdown fences, no explanation
- If a day header appears (like "Monday March 23" or "Day 1 - Mon"), use it for subsequent items until a new day header appears`

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { text, groupName } = body as { text: string; groupName?: string }

    if (!text || typeof text !== 'string') {
      return Response.json(
        { error: 'Missing or invalid "text" field' },
        { status: 400 },
      )
    }

    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      return Response.json(
        { error: 'ANTHROPIC_API_KEY is not configured' },
        { status: 500 },
      )
    }

    const client = new Anthropic({ apiKey })

    const userMessage = groupName
      ? `Group: ${groupName}\n\nSchedule:\n${text}`
      : text

    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
    })

    const content = response.content[0]
    if (content.type !== 'text') {
      return Response.json(
        { error: 'Unexpected response format from Claude' },
        { status: 500 },
      )
    }

    // Strip any accidental markdown fences
    let jsonText = content.text.trim()
    if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
    }

    const bookings: ParsedBooking[] = JSON.parse(jsonText)

    return Response.json({ bookings })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('parse-schedule error:', message)
    return Response.json({ error: message }, { status: 500 })
  }
}
