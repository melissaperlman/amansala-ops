'use client'

import { useEffect, useState } from 'react'
import { useSupabase } from '@/providers/supabase-provider'
import type { User } from '@supabase/supabase-js'

interface StaffProfile {
  display_name: string | null
  role: string | null
}

interface CurrentUser {
  /** The raw Supabase auth user, or null while loading / if signed out. */
  user: User | null
  /** The staff profile from the `staff` table, if one exists. */
  profile: StaffProfile | null
  /** True while the initial auth + profile fetch is in progress. */
  loading: boolean
}

/**
 * Hook that returns the current authenticated user from Supabase auth
 * together with their staff profile (display_name, role).
 *
 * Listens to auth state changes so the value updates on sign-in / sign-out.
 */
export function useCurrentUser(): CurrentUser {
  const supabase = useSupabase()
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<StaffProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function fetchUserAndProfile() {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser()

      if (cancelled) return

      setUser(authUser)

      if (authUser) {
        const { data } = await supabase
          .from('staff')
          .select('display_name, role')
          .eq('auth_id', authUser.id)
          .single()

        if (!cancelled) {
          setProfile(data ?? null)
        }
      } else {
        setProfile(null)
      }

      if (!cancelled) {
        setLoading(false)
      }
    }

    fetchUserAndProfile()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const authUser = session?.user ?? null
      setUser(authUser)

      if (authUser) {
        // Re-fetch profile on auth change.
        supabase
          .from('staff')
          .select('display_name, role')
          .eq('auth_id', authUser.id)
          .single()
          .then(({ data }) => {
            if (!cancelled) setProfile(data ?? null)
          })
      } else {
        setProfile(null)
      }
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [supabase])

  return { user, profile, loading }
}
