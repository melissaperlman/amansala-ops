'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from 'react'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'

/** Shape of the global filter state. Null values mean "all" (no filter). */
export interface FilterState {
  day: string | null
  room: string | null
  category: string | null
  group: string | null
  teacher: string | null
}

interface FilterContextValue extends FilterState {
  setDay: (day: string | null) => void
  setRoom: (room: string | null) => void
  setCategory: (category: string | null) => void
  setGroup: (group: string | null) => void
  setTeacher: (teacher: string | null) => void
  clearFilters: () => void
}

const FilterContext = createContext<FilterContextValue | undefined>(undefined)

const FILTER_KEYS: (keyof FilterState)[] = [
  'day',
  'room',
  'category',
  'group',
  'teacher',
]

export function FilterProvider({ children }: { children: ReactNode }) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const state: FilterState = useMemo(
    () => ({
      day: searchParams.get('day'),
      room: searchParams.get('room'),
      category: searchParams.get('category'),
      group: searchParams.get('group'),
      teacher: searchParams.get('teacher'),
    }),
    [searchParams],
  )

  const updateParam = useCallback(
    (key: keyof FilterState, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value === null) {
        params.delete(key)
      } else {
        params.set(key, value)
      }
      const qs = params.toString()
      router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false })
    },
    [searchParams, router, pathname],
  )

  const setDay = useCallback(
    (v: string | null) => updateParam('day', v),
    [updateParam],
  )
  const setRoom = useCallback(
    (v: string | null) => updateParam('room', v),
    [updateParam],
  )
  const setCategory = useCallback(
    (v: string | null) => updateParam('category', v),
    [updateParam],
  )
  const setGroup = useCallback(
    (v: string | null) => updateParam('group', v),
    [updateParam],
  )
  const setTeacher = useCallback(
    (v: string | null) => updateParam('teacher', v),
    [updateParam],
  )

  const clearFilters = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString())
    FILTER_KEYS.forEach((key) => params.delete(key))
    const qs = params.toString()
    router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false })
  }, [searchParams, router, pathname])

  const value = useMemo<FilterContextValue>(
    () => ({
      ...state,
      setDay,
      setRoom,
      setCategory,
      setGroup,
      setTeacher,
      clearFilters,
    }),
    [state, setDay, setRoom, setCategory, setGroup, setTeacher, clearFilters],
  )

  return (
    <FilterContext.Provider value={value}>{children}</FilterContext.Provider>
  )
}

export function useFilters() {
  const ctx = useContext(FilterContext)
  if (!ctx) {
    throw new Error('useFilters must be used within a FilterProvider')
  }
  return ctx
}
