import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

/**
 * Auth callback handler.
 * Supabase redirects here after the user clicks the magic link.
 * Exchanges the one-time code for a session, then redirects to the app.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')

  const next = searchParams.get('next') ?? '/schedule'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      return NextResponse.redirect(`${origin}${next}`)
    }

    // Exchange failed -- redirect to login with an error message.
    const loginUrl = new URL('/login', origin)
    loginUrl.searchParams.set('error', error.message)
    return NextResponse.redirect(loginUrl)
  }

  // No code present -- redirect to login.
  const loginUrl = new URL('/login', origin)
  loginUrl.searchParams.set('error', 'Missing authentication code')
  return NextResponse.redirect(loginUrl)
}
