'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSupabase } from '@/providers/supabase-provider'
import type { DietaryProfile } from '@/lib/types/database'

export interface UseDietaryOptions {
  groupId?: string | null
}

export interface UseDietaryReturn {
  profiles: DietaryProfile[]
  loading: boolean
  error: string | null
  updateDietary: (
    groupId: string,
    data: Omit<DietaryProfile, 'id' | 'group_id'>,
  ) => Promise<DietaryProfile | null>
}

export function useDietary(options: UseDietaryOptions = {}): UseDietaryReturn {
  const supabase = useSupabase()
  const [profiles, setProfiles] = useState<DietaryProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { groupId } = options

  const fetchProfiles = useCallback(async () => {
    setLoading(true)
    setError(null)

    let query = supabase.from('dietary_profiles').select('*')

    if (groupId !== undefined && groupId !== null) {
      query = query.eq('group_id', groupId)
    }

    const { data, error: fetchError } = await query

    if (fetchError) {
      setError(fetchError.message)
      setProfiles([])
    } else {
      setProfiles((data as DietaryProfile[]) ?? [])
    }

    setLoading(false)
  }, [supabase, groupId])

  useEffect(() => {
    fetchProfiles()
  }, [fetchProfiles])

  const updateDietary = useCallback(
    async (
      targetGroupId: string,
      data: Omit<DietaryProfile, 'id' | 'group_id'>,
    ): Promise<DietaryProfile | null> => {
      const { data: upserted, error: upsertError } = await supabase
        .from('dietary_profiles')
        .upsert(
          {
            group_id: targetGroupId,
            ...data,
          },
          { onConflict: 'group_id' },
        )
        .select()
        .single()

      if (upsertError) {
        setError(upsertError.message)
        return null
      }

      const result = upserted as DietaryProfile

      // Update local state
      setProfiles((prev) => {
        const idx = prev.findIndex((p) => p.group_id === targetGroupId)
        if (idx >= 0) {
          const updated = [...prev]
          updated[idx] = result
          return updated
        }
        return [...prev, result]
      })

      return result
    },
    [supabase],
  )

  return { profiles, loading, error, updateDietary }
}
