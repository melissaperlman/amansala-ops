'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useSupabase } from '@/providers/supabase-provider'
import type { Booking, BookingCategory } from '@/lib/types/database'
import type { RealtimeChannel } from '@supabase/supabase-js'

export interface UseBookingsOptions {
  date?: string
  groupId?: string | null
  category?: string | null
  room?: string | null
}

export interface UseBookingsReturn {
  bookings: Booking[]
  loading: boolean
  error: string | null
  createBooking: (data: Omit<Booking, 'id' | 'version' | 'updated_at'>) => Promise<Booking | null>
  updateBooking: (id: string, data: Partial<Omit<Booking, 'id' | 'version' | 'updated_at'>>) => Promise<Booking | null>
  deleteBooking: (id: string) => Promise<boolean>
}

export function useBookings(options: UseBookingsOptions = {}): UseBookingsReturn {
  const supabase = useSupabase()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)

  const { date, groupId, category, room } = options

  const fetchBookings = useCallback(async () => {
    setLoading(true)
    setError(null)

    let query = supabase.from('bookings').select('*')

    if (date) {
      query = query.eq('date', date)
    }
    if (groupId !== undefined && groupId !== null) {
      query = query.eq('group_id', groupId)
    }
    if (category) {
      query = query.eq('category', category)
    }
    if (room) {
      query = query.eq('room', room)
    }

    query = query.order('date', { ascending: true }).order('start_time', { ascending: true })

    const { data, error: fetchError } = await query

    if (fetchError) {
      setError(fetchError.message)
      setBookings([])
    } else {
      setBookings((data as Booking[]) ?? [])
    }

    setLoading(false)
  }, [supabase, date, groupId, category, room])

  // Initial fetch and realtime subscription
  useEffect(() => {
    fetchBookings()

    const channel = supabase
      .channel('bookings-changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'bookings' },
        (payload) => {
          const newBooking = payload.new as Booking
          setBookings((prev) => [...prev, newBooking].sort((a, b) => {
            const dateCmp = a.date.localeCompare(b.date)
            return dateCmp !== 0 ? dateCmp : a.start_time.localeCompare(b.start_time)
          }))
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'bookings' },
        (payload) => {
          const updated = payload.new as Booking
          setBookings((prev) =>
            prev.map((b) => (b.id === updated.id ? updated : b)),
          )
        },
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'bookings' },
        (payload) => {
          const deleted = payload.old as { id: string }
          setBookings((prev) => prev.filter((b) => b.id !== deleted.id))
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
  }, [supabase, fetchBookings])

  const createBooking = useCallback(
    async (
      data: Omit<Booking, 'id' | 'version' | 'updated_at'>,
    ): Promise<Booking | null> => {
      const { data: inserted, error: insertError } = await supabase
        .from('bookings')
        .insert({
          ...data,
          version: 1,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (insertError) {
        setError(insertError.message)
        return null
      }

      return inserted as Booking
    },
    [supabase],
  )

  const updateBooking = useCallback(
    async (
      id: string,
      data: Partial<Omit<Booking, 'id' | 'version' | 'updated_at'>>,
    ): Promise<Booking | null> => {
      // Find current version for optimistic locking
      const current = bookings.find((b) => b.id === id)
      if (!current) {
        setError('Booking not found in local state')
        return null
      }

      const { data: updated, error: updateError } = await supabase
        .from('bookings')
        .update({
          ...data,
          version: current.version + 1,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .eq('version', current.version) // optimistic locking
        .select()
        .single()

      if (updateError) {
        setError(
          updateError.code === 'PGRST116'
            ? 'Conflict: booking was modified by another user. Please refresh.'
            : updateError.message,
        )
        return null
      }

      return updated as Booking
    },
    [supabase, bookings],
  )

  const deleteBooking = useCallback(
    async (id: string): Promise<boolean> => {
      const { error: deleteError } = await supabase
        .from('bookings')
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

  return { bookings, loading, error, createBooking, updateBooking, deleteBooking }
}
