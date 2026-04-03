'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSupabase } from '@/providers/supabase-provider'
import type { TourDetails, TourSignup } from '@/lib/types/database'

export interface UseTourDetailsOptions {
  bookingId?: string | null
}

export interface UseTourDetailsReturn {
  details: TourDetails[]
  signups: TourSignup[]
  loading: boolean
  error: string | null
  updateDetails: (
    bookingId: string,
    data: Omit<TourDetails, 'id' | 'booking_id'>,
  ) => Promise<TourDetails | null>
  updateSignup: (
    bookingId: string,
    groupId: string,
    signupCount: number,
  ) => Promise<TourSignup | null>
}

export function useTourDetails(
  options: UseTourDetailsOptions = {},
): UseTourDetailsReturn {
  const supabase = useSupabase()
  const [details, setDetails] = useState<TourDetails[]>([])
  const [signups, setSignups] = useState<TourSignup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { bookingId } = options

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)

    let detailsQuery = supabase.from('tour_details').select('*')
    let signupsQuery = supabase.from('tour_signups').select('*')

    if (bookingId !== undefined && bookingId !== null) {
      detailsQuery = detailsQuery.eq('booking_id', bookingId)
      signupsQuery = signupsQuery.eq('booking_id', bookingId)
    }

    const [detailsResult, signupsResult] = await Promise.all([
      detailsQuery,
      signupsQuery,
    ])

    if (detailsResult.error) {
      setError(detailsResult.error.message)
    } else {
      setDetails((detailsResult.data as TourDetails[]) ?? [])
    }

    if (signupsResult.error) {
      setError((prev) => prev ? `${prev}; ${signupsResult.error!.message}` : signupsResult.error!.message)
    } else {
      setSignups((signupsResult.data as TourSignup[]) ?? [])
    }

    setLoading(false)
  }, [supabase, bookingId])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const updateDetails = useCallback(
    async (
      targetBookingId: string,
      data: Omit<TourDetails, 'id' | 'booking_id'>,
    ): Promise<TourDetails | null> => {
      const { data: upserted, error: upsertError } = await supabase
        .from('tour_details')
        .upsert(
          {
            booking_id: targetBookingId,
            ...data,
          },
          { onConflict: 'booking_id' },
        )
        .select()
        .single()

      if (upsertError) {
        setError(upsertError.message)
        return null
      }

      const result = upserted as TourDetails

      setDetails((prev) => {
        const idx = prev.findIndex((d) => d.booking_id === targetBookingId)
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

  const updateSignup = useCallback(
    async (
      targetBookingId: string,
      groupId: string,
      signupCount: number,
    ): Promise<TourSignup | null> => {
      const { data: upserted, error: upsertError } = await supabase
        .from('tour_signups')
        .upsert(
          {
            booking_id: targetBookingId,
            group_id: groupId,
            signups: signupCount,
          },
          { onConflict: 'booking_id,group_id' },
        )
        .select()
        .single()

      if (upsertError) {
        setError(upsertError.message)
        return null
      }

      const result = upserted as TourSignup

      setSignups((prev) => {
        const idx = prev.findIndex(
          (s) => s.booking_id === targetBookingId && s.group_id === groupId,
        )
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

  return { details, signups, loading, error, updateDetails, updateSignup }
}
