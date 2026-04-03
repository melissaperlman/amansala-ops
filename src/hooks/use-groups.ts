'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useSupabase } from '@/providers/supabase-provider'
import type { Group } from '@/lib/types/database'
import type { RealtimeChannel } from '@supabase/supabase-js'

export interface UseGroupsOptions {
  includeArchived?: boolean
}

export interface UseGroupsReturn {
  groups: Group[]
  archivedGroups: Group[]
  loading: boolean
  error: string | null
  createGroup: (data: Omit<Group, 'id' | 'created_at' | 'updated_at'>) => Promise<Group | null>
  updateGroup: (id: string, data: Partial<Omit<Group, 'id' | 'created_at' | 'updated_at'>>) => Promise<Group | null>
  archiveGroup: (id: string) => Promise<boolean>
  restoreGroup: (id: string) => Promise<boolean>
}

export function useGroups(options: UseGroupsOptions = {}): UseGroupsReturn {
  const supabase = useSupabase()
  const [allGroups, setAllGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)
  const instanceId = useId()
  const { includeArchived = false } = options

  const fetchGroups = useCallback(async () => {
    setLoading(true)
    setError(null)

    const { data, error: fetchError } = await supabase
      .from('groups')
      .select('*')
      .order('arrival_date', { ascending: true })

    if (fetchError) {
      setError(fetchError.message)
      setAllGroups([])
    } else {
      setAllGroups((data as Group[]) ?? [])
    }

    setLoading(false)
  }, [supabase])

  // Auto-archive groups whose departure_date is in the past
  const autoArchive = useCallback(async () => {
    const today = new Date().toISOString().slice(0, 10)

    const stale = allGroups.filter(
      (g) =>
        !g.is_archived &&
        g.departure_date !== null &&
        g.departure_date < today,
    )

    if (stale.length === 0) return

    const ids = stale.map((g) => g.id)

    const { error: archiveError } = await supabase
      .from('groups')
      .update({ is_archived: true, updated_at: new Date().toISOString() })
      .in('id', ids)

    if (archiveError) {
      console.error('Auto-archive failed:', archiveError.message)
    } else {
      // Optimistically update local state
      setAllGroups((prev) =>
        prev.map((g) => (ids.includes(g.id) ? { ...g, is_archived: true } : g)),
      )
    }
  }, [supabase, allGroups])

  useEffect(() => {
    fetchGroups()

    const channel = supabase
      .channel(`groups-changes-${instanceId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'groups' },
        (payload) => {
          setAllGroups((prev) => [...prev, payload.new as Group])
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'groups' },
        (payload) => {
          const updated = payload.new as Group
          setAllGroups((prev) =>
            prev.map((g) => (g.id === updated.id ? updated : g)),
          )
        },
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'groups' },
        (payload) => {
          const deleted = payload.old as { id: string }
          setAllGroups((prev) => prev.filter((g) => g.id !== deleted.id))
        },
      )
      .subscribe()

    channelRef.current = channel

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
    }
  }, [supabase, fetchGroups])

  // Run auto-archive after initial load
  useEffect(() => {
    if (!loading && allGroups.length > 0) {
      autoArchive()
    }
    // Only run when loading transitions to false
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading])

  const groups = useMemo(
    () => allGroups.filter((g) => !g.is_archived),
    [allGroups],
  )

  const archivedGroups = useMemo(
    () => allGroups.filter((g) => g.is_archived),
    [allGroups],
  )

  const createGroup = useCallback(
    async (
      data: Omit<Group, 'id' | 'created_at' | 'updated_at'>,
    ): Promise<Group | null> => {
      const { data: inserted, error: insertError } = await supabase
        .from('groups')
        .insert({
          ...data,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (insertError) {
        setError(insertError.message)
        return null
      }

      return inserted as Group
    },
    [supabase],
  )

  const updateGroup = useCallback(
    async (
      id: string,
      data: Partial<Omit<Group, 'id' | 'created_at' | 'updated_at'>>,
    ): Promise<Group | null> => {
      const { data: updated, error: updateError } = await supabase
        .from('groups')
        .update({ ...data, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single()

      if (updateError) {
        setError(updateError.message)
        return null
      }

      return updated as Group
    },
    [supabase],
  )

  const archiveGroup = useCallback(
    async (id: string): Promise<boolean> => {
      const result = await updateGroup(id, { is_archived: true })
      return result !== null
    },
    [updateGroup],
  )

  const restoreGroup = useCallback(
    async (id: string): Promise<boolean> => {
      const result = await updateGroup(id, { is_archived: false })
      return result !== null
    },
    [updateGroup],
  )

  return {
    groups: includeArchived ? allGroups : groups,
    archivedGroups,
    loading,
    error,
    createGroup,
    updateGroup,
    archiveGroup,
    restoreGroup,
  }
}
