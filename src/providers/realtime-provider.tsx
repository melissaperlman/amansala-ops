'use client'

import { type ReactNode } from 'react'
import { SupabaseProvider, useSupabase } from './supabase-provider'

/**
 * RealtimeProvider -- a thin wrapper around SupabaseProvider.
 *
 * Individual hooks (useBookings, useGroups, etc.) manage their own
 * Supabase Realtime subscriptions using the shared client from
 * `useSupabase()`. This provider exists as a named boundary so the
 * architecture intent is clear in the component tree.
 *
 * Usage in layout:
 *   <RealtimeProvider>
 *     {children}
 *   </RealtimeProvider>
 *
 * In hooks:
 *   const supabase = useSupabase()
 *   useEffect(() => {
 *     const channel = supabase.channel('bookings')
 *       .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, handler)
 *       .subscribe()
 *     return () => { supabase.removeChannel(channel) }
 *   }, [supabase])
 */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  return <>{children}</>
}

// Re-export for convenience so consumers don't need two imports.
export { useSupabase }
