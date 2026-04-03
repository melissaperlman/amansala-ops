'use client'

import { useMemo } from 'react'
import { useTransport } from '@/hooks/use-transport'
import { useGroups } from '@/hooks/use-groups'
import { useFilters } from '@/providers/filter-provider'
import type { TransportArrival, Group } from '@/lib/types/database'
import { formatDate, fmt12 } from '@/lib/utils/time'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Inline badge components
// ---------------------------------------------------------------------------

function AirportBadge({ airport }: { airport: string }) {
  const lower = airport.toLowerCase()
  const isCancun = lower.includes('cancun') || lower === 'cun'
  const isTulum = lower.includes('tulum') || lower === 'tqo'

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold',
        isCancun && 'bg-[#dbeafe] text-[#1e40af]',
        isTulum && 'bg-[#d1fae5] text-[#065f46]',
        !isCancun && !isTulum && 'bg-[#f5f0eb] text-[#5a4a3a]',
      )}
    >
      {airport}
    </span>
  )
}

function DriverBadge({ driver }: { driver: string }) {
  const lower = driver.toLowerCase().trim()

  const colorMap: Record<string, string> = {
    salomon: 'bg-[#dbeafe] text-[#1e40af]',
    irving: 'bg-[#d1fae5] text-[#065f46]',
    ot: 'bg-[#fef3c7] text-[#92400e]',
  }

  const classes = colorMap[lower] ?? 'bg-[#f5f0eb] text-[#5a4a3a]'

  if (!driver.trim()) return null

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold',
        classes,
      )}
    >
      {driver}
    </span>
  )
}

// ---------------------------------------------------------------------------
// TransportStatsBar
// ---------------------------------------------------------------------------

interface TransportStatsBarProps {
  totalGuests: number
  cancunCount: number
  tulumCount: number
  driverCounts: Record<string, number>
  totalRate: number
}

function TransportStatsBar({
  totalGuests,
  cancunCount,
  tulumCount,
  driverCounts,
  totalRate,
}: TransportStatsBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#e8e4df] bg-white p-4 shadow-sm">
      <StatPill label="Total Guests" value={totalGuests} />
      <StatPill label="Cancun" value={cancunCount} className="bg-[#dbeafe] text-[#1e40af]" />
      <StatPill label="Tulum" value={tulumCount} className="bg-[#d1fae5] text-[#065f46]" />

      <span className="mx-1 h-5 w-px bg-[#e8e4df]" />

      {Object.entries(driverCounts).map(([driver, count]) => (
        <StatPill
          key={driver}
          label={driver}
          value={count}
          className="bg-[#f5f0eb] text-[#5a4a3a]"
        />
      ))}

      <span className="mx-1 h-5 w-px bg-[#e8e4df]" />

      <span className="text-sm font-bold text-[#4a8c5c]">
        ${totalRate.toLocaleString()} total
      </span>
    </div>
  )
}

function StatPill({
  label,
  value,
  className,
}: {
  label: string
  value: number
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
        className ?? 'bg-[#f5f0eb] text-[#5a4a3a]',
      )}
    >
      {label}
      <span className="font-bold">{value}</span>
    </span>
  )
}

// ---------------------------------------------------------------------------
// Transport Page
// ---------------------------------------------------------------------------

export default function TransportPage() {
  const { group: filterGroupId } = useFilters()
  const { arrivals, loading, stats } = useTransport(
    filterGroupId ? { groupId: filterGroupId } : {},
  )
  const { groups, loading: loadingGroups } = useGroups()

  /** Arrivals grouped by date, dates sorted chronologically. */
  const arrivalsByDate = useMemo(() => {
    const map = new Map<string, TransportArrival[]>()
    for (const a of arrivals) {
      const list = map.get(a.date) ?? []
      list.push(a)
      map.set(a.date, list)
    }
    // Sort entries by date
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, items]) => ({
        date,
        items: items.sort((x, y) => (x.time ?? '').localeCompare(y.time ?? '')),
      }))
  }, [arrivals])

  const groupLookup = useMemo(() => {
    const m = new Map<string, Group>()
    for (const g of groups) m.set(g.id, g)
    return m
  }, [groups])

  // --- Loading skeleton ---
  if (loading || loadingGroups) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-8 w-48 rounded-lg" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    )
  }

  // --- Empty state ---
  if (arrivals.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-heading text-xl font-semibold text-[#1a1a1a]">Transport</h1>
          <p className="mt-1 text-sm text-[#9a9490]">
            Arrival and departure transport logistics.
          </p>
        </div>
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <span className="text-5xl">&#9992;&#65039;</span>
          <h2 className="mt-4 text-lg font-semibold text-[#1a1a1a]">
            No transport entries
          </h2>
          <p className="mt-1 text-sm text-[#9a9490]">
            Transport arrivals will appear here once added.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page title */}
      <div>
        <h1 className="font-heading text-xl font-semibold text-[#1a1a1a]">Transport</h1>
        <p className="mt-1 text-sm text-[#9a9490]">
          Arrival and departure transport logistics.
        </p>
      </div>

      {/* Stats bar */}
      <TransportStatsBar {...stats} />

      {/* Arrivals grouped by date */}
      {arrivalsByDate.map(({ date, items }) => (
        <section key={date} className="space-y-3">
          <h2 className="text-base font-semibold text-[#1a1a1a]">{formatDate(date)}</h2>

          <div className="overflow-x-auto rounded-xl border border-[#e8e4df] bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#e8e4df] bg-[#faf8f6] text-left text-[11px] font-semibold uppercase tracking-wide text-[#9a9490]">
                  <th className="px-4 py-2.5">Time</th>
                  <th className="px-4 py-2.5">Guest</th>
                  <th className="px-4 py-2.5">Group</th>
                  <th className="px-4 py-2.5">Room</th>
                  <th className="px-4 py-2.5">Flight</th>
                  <th className="px-4 py-2.5">Airport</th>
                  <th className="px-4 py-2.5">Driver</th>
                  <th className="px-4 py-2.5">Rate</th>
                  <th className="px-4 py-2.5">Notes</th>
                </tr>
              </thead>
              <tbody>
                {items.map((a) => {
                  const group = groupLookup.get(a.group_id)
                  return (
                    <tr
                      key={a.id}
                      className="border-b border-[#f0ebe5] transition-colors last:border-0 hover:bg-[#faf8f6]"
                    >
                      <td className="px-4 py-2.5 font-medium text-[#1a1a1a]">
                        {a.time ? fmt12(a.time) : '--'}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[#1a1a1a]">
                        {a.first_name} {a.last_name}
                      </td>
                      <td className="px-4 py-2.5">
                        {group ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium">
                            <span
                              className="inline-block size-2 rounded-full"
                              style={{ backgroundColor: group.color }}
                            />
                            <span style={{ color: group.color }}>
                              {group.short_name || group.label}
                            </span>
                          </span>
                        ) : (
                          <span className="text-[#9a9490]">--</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-[#5a4a3a]">{a.room || '--'}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#5a4a3a]">
                        {a.flight || '--'}
                      </td>
                      <td className="px-4 py-2.5">
                        <AirportBadge airport={a.airport} />
                      </td>
                      <td className="px-4 py-2.5">
                        <DriverBadge driver={a.driver} />
                      </td>
                      <td className="px-4 py-2.5 font-bold text-[#4a8c5c]">
                        {a.rate > 0 ? `$${a.rate}` : '--'}
                      </td>
                      <td className="max-w-48 truncate px-4 py-2.5 text-[#9a9490]">
                        {a.notes || '--'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  )
}
