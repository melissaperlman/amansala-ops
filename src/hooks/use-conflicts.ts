'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSupabase } from '@/providers/supabase-provider'

export interface RoomConflict {
  booking_id_a: string
  booking_id_b: string
  room: string
  overlap_start: string
  overlap_end: string
}

export interface UseConflictsOptions {
  date: string
}

export interface UseConflictsReturn {
  conflicts: RoomConflict[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

export function useConflicts(options: UseConflictsOptions): UseConflictsReturn {
  const supabase = useSupabase()
  const [conflicts, setConflicts] = useState<RoomConflict[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { date } = options

  const fetchConflicts = useCallback(async () => {
    if (!date) {
      setConflicts([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    const { data, error: rpcError } = await supabase.rpc(
      'detect_room_conflicts',
      { target_date: date },
    )

    if (rpcError) {
      setError(rpcError.message)
      setConflicts([])
    } else {
      setConflicts((data as RoomConflict[]) ?? [])
    }

    setLoading(false)
  }, [supabase, date])

  useEffect(() => {
    fetchConflicts()
  }, [fetchConflicts])

  return { conflicts, loading, error, refetch: fetchConflicts }
}
