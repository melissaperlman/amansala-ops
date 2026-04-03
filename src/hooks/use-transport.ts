'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSupabase } from '@/providers/supabase-provider'
import type { TransportArrival } from '@/lib/types/database'
import type { RealtimeChannel } from '@supabase/supabase-js'

export interface UseTransportOptions {
  groupId?: string | null
}

export interface TransportStats {
  totalGuests: number
  cancunCount: number
  tulumCount: number
  driverCounts: Record<string, number>
  totalRate: number
}

export interface UseTransportReturn {
  arrivals: TransportArrival[]
  loading: boolean
  error: string | null
  stats: TransportStats
  createArrival: (data: Omit<TransportArrival, 'id'>) => Promise<TransportArrival | null>
  updateArrival: (id: string, data: Partial<Omit<TransportArrival, 'id'>>) => Promise<TransportArrival | null>
  deleteArrival: (id: string) => Promise<boolean>
}

export function useTransport(options: UseTransportOptions = {}): UseTransportReturn {
  const supabase = useSupabase()
  const [arrivals, setArrivals] = useState<TransportArrival[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)
  const { groupId } = options

  const fetchArrivals = useCallback(async () => {
    setLoading(true)
    setError(null)

    let query = supabase.from('transport_arrivals').select('*')

    if (groupId !== undefined && groupId !== null) {
      query = query.eq('group_id', groupId)
    }

    query = query.order('date', { ascending: true }).order('time', { ascending: true })

    const { data, error: fetchError } = await query

    if (fetchError) {
      setError(fetchError.message)
      setArrivals([])
    } else {
      setArrivals((data as TransportArrival[]) ?? [])
    }

    setLoading(false)
  }, [supabase, groupId])

  useEffect(() => {
    fetchArrivals()

    const channel = supabase
      .channel('transport-changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'transport_arrivals' },
        (payload) => {
          setArrivals((prev) => [...prev, payload.new as TransportArrival])
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'transport_arrivals' },
        (payload) => {
          const updated = payload.new as TransportArrival
          setArrivals((prev) =>
            prev.map((a) => (a.id === updated.id ? updated : a)),
          )
        },
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'transport_arrivals' },
        (payload) => {
          const deleted = payload.old as { id: string }
          setArrivals((prev) => prev.filter((a) => a.id !== deleted.id))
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
  }, [supabase, fetchArrivals])

  const stats = useMemo<TransportStats>(() => {
    const totalGuests = arrivals.length
    const cancunCount = arrivals.filter(
      (a) => a.airport.toLowerCase().includes('cancun') || a.airport.toLowerCase() === 'cun',
    ).length
    const tulumCount = arrivals.filter(
      (a) => a.airport.toLowerCase().includes('tulum') || a.airport.toLowerCase() === 'tqo',
    ).length

    const driverCounts: Record<string, number> = {}
    for (const arrival of arrivals) {
      const driver = arrival.driver.trim()
      if (driver) {
        driverCounts[driver] = (driverCounts[driver] ?? 0) + 1
      }
    }

    const totalRate = arrivals.reduce((sum, a) => sum + (a.rate ?? 0), 0)

    return { totalGuests, cancunCount, tulumCount, driverCounts, totalRate }
  }, [arrivals])

  const createArrival = useCallback(
    async (data: Omit<TransportArrival, 'id'>): Promise<TransportArrival | null> => {
      const { data: inserted, error: insertError } = await supabase
        .from('transport_arrivals')
        .insert(data)
        .select()
        .single()

      if (insertError) {
        setError(insertError.message)
        return null
      }

      return inserted as TransportArrival
    },
    [supabase],
  )

  const updateArrival = useCallback(
    async (
      id: string,
      data: Partial<Omit<TransportArrival, 'id'>>,
    ): Promise<TransportArrival | null> => {
      const { data: updated, error: updateError } = await supabase
        .from('transport_arrivals')
        .update(data)
        .eq('id', id)
        .select()
        .single()

      if (updateError) {
        setError(updateError.message)
        return null
      }

      return updated as TransportArrival
    },
    [supabase],
  )

  const deleteArrival = useCallback(
    async (id: string): Promise<boolean> => {
      const { error: deleteError } = await supabase
        .from('transport_arrivals')
        .delete()
        .eq('id', id)

      if (deleteError) {
        setError(deleteError.message)
        return false
      }

      return true
    },
    [supabase],
  )

  return { arrivals, loading, error, stats, createArrival, updateArrival, deleteArrival }
}
