import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const body = await request.json()

    const { teacher_name, group_name, arrival_date, departure_date, pax, morning_time, schedule_data, days, schedule_text } = body

    if (!teacher_name || !schedule_data) {
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 })
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    )

    const { error } = await supabase.from('teacher_submissions').insert({
      teacher_name,
      group_name: group_name || null,
      arrival_date: arrival_date || null,
      departure_date: departure_date || null,
      pax: pax || null,
      morning_time: morning_time || null,
      schedule_data,
      days: days || null,
      schedule_text: schedule_text || null,
    })

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ success: false, error: message }, { status: 500 })
  }
}
