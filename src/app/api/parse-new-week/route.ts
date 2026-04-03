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

interface ParsedGroup {
  groupName: string
  pax: number
  lastDay: string
  bookings: ParsedBooking[]
}

const SYSTEM_PROMPT = `You are a retreat schedule parser for Amansala Eco Resort in Tulum, Mexico.

Parse the pasted schedule text and return a JSON object with these fields:
- groupName: string — the retreat/group name extracted from the text (e.g. "Meghan Kinsey Retreat", "I Am Woman")
- pax: number — the number of guests if mentioned, otherwise 0
- lastDay: string — the last day of the retreat in format "YYYY-MM-DD" if determinable, otherwise empty string
- bookings: array of booking objects

Each booking object has:
- title: string — the activity name
- subtitle: string — additional description, or empty string
- teacher: string — instructor name if mentioned, or empty string
- day: string — format "Mon 23" (3-letter weekday + day number)
- room: string — one of: Heaven, Chica, BF, Grande, Sky, Beach, or empty string
- start: string — 24h format "HH:MM"
- end: string — 24h format "HH:MM" (estimate if not given)
- pax: number — participant count if mentioned, otherwise 0
- notes: string — extra notes, or empty string
- status: "confirmed" or "requested"
- category: "classes" | "meals" | "tours" | "soul"
- optional: boolean
- price: string — price if mentioned, or empty string

Category rules:
- classes: yoga, meditation, pilates, fitness, workshops
- meals: breakfast, lunch, dinner, snacks
- tours: cenote, ruins, mangroves, any off-site excursion
- soul: sound healing, temazcal, massage, reiki, cacao ceremony, breathwork

Rules:
- 24h time format
- Room mapping: heaven->Heaven, chica->Chica, bf/big flat->BF, grande->Grande, sky/sky deck->Sky, beach->Beach
- Return ONLY valid JSON, no markdown fences, no explanation`

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { schedules } = body as { schedules: Array<{ text: string }> }

    if (!Array.isArray(schedules) || schedules.length === 0) {
      return Response.json(
        { error: 'Missing or invalid "schedules" array' },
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

    const groups: ParsedGroup[] = await Promise.all(
      schedules.map(async (schedule) => {
        const response = await client.messages.create({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 4096,
          system: SYSTEM_PROMPT,
          messages: [{ role: 'user', content: schedule.text }],
        })

        const content = response.content[0]
        if (content.type !== 'text') {
          throw new Error('Unexpected response format from Claude')
        }

        let jsonText = content.text.trim()
        if (jsonText.startsWith('```')) {
          jsonText = jsonText
            .replace(/^```(?:json)?\n?/, '')
            .replace(/\n?```$/, '')
        }

        return JSON.parse(jsonText) as ParsedGroup
      }),
    )

    return Response.json({ groups })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('parse-new-week error:', message)
    return Response.json({ error: message }, { status: 500 })
  }
}
