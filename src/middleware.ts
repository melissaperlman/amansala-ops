import { type NextRequest, NextResponse } from 'next/server'
import { createMiddlewareClient } from '@/lib/supabase/middleware'

const PUBLIC_ROUTES = ['/login', '/callback', '/api', '/schedule-builder']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow root landing page without auth
  if (pathname === '/') {
    return NextResponse.next()
  }

  // Skip public routes entirely — no Supabase call, no redirect
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next()
  }

  try {
    const { user, response } = await createMiddlewareClient(request)

    if (!user) {
      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = '/login'
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }

    return response
  } catch {
    // If Supabase fails, let the request through rather than looping
    return NextResponse.next()
  }
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
