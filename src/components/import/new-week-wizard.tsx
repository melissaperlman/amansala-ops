'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import type { Booking, Group } from '@/lib/types/database'
import { CATEGORIES, GROUP_PALETTE } from '@/lib/utils/constants'
import {
  Loader2Icon,
  PlusIcon,
  Trash2Icon,
  AlertTriangleIcon,
  CheckCircle2Icon,
} from 'lucide-react'

interface ParsedBooking {
  title: string
  subtitle: string
  teacher: string
  day: string
  room: string
  start: string
  end: string
  pax: number
  notes: string
  status: 'confirmed' | 'requested'
  category: 'classes' | 'meals' | 'tours' | 'soul'
  optional: boolean
  price: string
}

interface ParsedGroup {
  groupName: string
  pax: number
  lastDay: string
  bookings: ParsedBooking[]
}

interface ScheduleSlot {
  id: number
  text: string
}

interface NewWeekWizardProps {
  open: boolean
  onClose: () => void
  onApply: (groups: Group[], bookings: Partial<Booking>[]) => void
}

let slotCounter = 1

export function NewWeekWizard({ open, onClose, onApply }: NewWeekWizardProps) {
  const [step, setStep] = useState<1 | 2>(1)
  const [weekStart, setWeekStart] = useState('')
  const [slots, setSlots] = useState<ScheduleSlot[]>([
    { id: slotCounter++, text: '' },
  ])
  const [parsedGroups, setParsedGroups] = useState<ParsedGroup[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setStep(1)
    setWeekStart('')
    setSlots([{ id: slotCounter++, text: '' }])
    setParsedGroups([])
    setLoading(false)
    setError(null)
  }

  function handleClose() {
    reset()
    onClose()
  }

  function addSlot() {
    setSlots((prev) => [...prev, { id: slotCounter++, text: '' }])
  }

  function removeSlot(id: number) {
    setSlots((prev) => prev.filter((s) => s.id !== id))
  }

  function updateSlotText(id: number, text: string) {
    setSlots((prev) => prev.map((s) => (s.id === id ? { ...s, text } : s)))
  }

  async function handleParseAll() {
    const filledSlots = slots.filter((s) => s.text.trim())
    if (filledSlots.length === 0) return

    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/parse-new-week', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schedules: filledSlots.map((s) => ({ text: s.text })),
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error ?? 'Failed to parse schedules')
      }

      setParsedGroups(data.groups)
      setStep(2)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Parse failed')
    } finally {
      setLoading(false)
    }
  }

  function handleApply() {
    const groups: Group[] = parsedGroups.map((pg, i) => ({
      id: crypto.randomUUID(),
      slug: pg.groupName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
      label: pg.groupName,
      short_name: pg.groupName.split(' ').map((w) => w[0]).join('').slice(0, 3).toUpperCase(),
      color: GROUP_PALETTE[i % GROUP_PALETTE.length],
      pax: pg.pax,
      arrival_date: weekStart || null,
      departure_date: pg.lastDay || null,
      is_archived: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))

    const bookings: Partial<Booking>[] = parsedGroups.flatMap((pg, groupIdx) =>
      pg.bookings.map((b) => ({
        group_id: groups[groupIdx].id,
        title: b.title,
        subtitle: b.subtitle,
        teacher: b.teacher,
        room: b.room,
        start_time: `${b.start}:00`,
        end_time: `${b.end}:00`,
        pax: b.pax,
        notes: b.notes,
        status: b.status,
        category: b.category,
        is_optional: b.optional,
        price: b.price,
      })),
    )

    onApply(groups, bookings)
    handleClose()
  }

  function categoryBreakdown(bookings: ParsedBooking[]) {
    const counts: Record<string, number> = {}
    for (const b of bookings) {
      counts[b.category] = (counts[b.category] ?? 0) + 1
    }
    return counts
  }

  return (
    <Dialog open={open} onOpenChange={(val) => !val && handleClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {step === 1 ? 'New Week Setup' : 'Preview New Week'}
          </DialogTitle>
          <DialogDescription>
            {step === 1
              ? 'Paste each group schedule into a separate slot. We will extract groups and bookings.'
              : `${parsedGroups.length} groups detected with ${parsedGroups.reduce((sum, g) => sum + g.bookings.length, 0)} total bookings.`}
          </DialogDescription>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="week-start">Week Start Date</Label>
              <Input
                id="week-start"
                type="date"
                value={weekStart}
                onChange={(e) => setWeekStart(e.target.value)}
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Group Schedules</Label>
                <Button variant="outline" size="sm" onClick={addSlot}>
                  <PlusIcon className="size-3.5" />
                  Add Group
                </Button>
              </div>

              {slots.map((slot, idx) => (
                <div key={slot.id} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                      Group {idx + 1}
                    </span>
                    {slots.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => removeSlot(slot.id)}
                      >
                        <Trash2Icon className="size-3" />
                      </Button>
                    )}
                  </div>
                  <Textarea
                    value={slot.text}
                    onChange={(e) => updateSlotText(slot.id, e.target.value)}
                    placeholder="Paste schedule for this group..."
                    className="min-h-28 font-mono text-xs"
                  />
                </div>
              ))}
            </div>

            {error && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded-lg border border-amber-300/50 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
              <span>
                This will replace all current groups and bookings for the
                selected week.
              </span>
            </div>

            <div className="space-y-3">
              {parsedGroups.map((pg, i) => {
                const breakdown = categoryBreakdown(pg.bookings)
                const color = GROUP_PALETTE[i % GROUP_PALETTE.length]

                return (
                  <div
                    key={i}
                    className="rounded-lg border p-3"
                    style={{ borderLeftWidth: 4, borderLeftColor: color }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="size-3 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span className="font-medium">{pg.groupName}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {pg.pax} pax
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-2">
                      {Object.entries(breakdown).map(([cat, count]) => (
                        <span
                          key={cat}
                          className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs"
                        >
                          <span>
                            {CATEGORIES[cat as keyof typeof CATEGORIES]?.icon}
                          </span>
                          <span>
                            {CATEGORIES[cat as keyof typeof CATEGORIES]?.label}
                          </span>
                          <span className="font-medium">{count}</span>
                        </span>
                      ))}
                    </div>

                    {pg.lastDay && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Through {pg.lastDay}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <DialogFooter>
          {step === 1 && (
            <Button
              onClick={handleParseAll}
              disabled={
                !slots.some((s) => s.text.trim()) || loading
              }
            >
              {loading ? (
                <>
                  <Loader2Icon className="size-4 animate-spin" />
                  Parsing All...
                </>
              ) : (
                'Parse All'
              )}
            </Button>
          )}
          {step === 2 && (
            <>
              <Button variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button onClick={handleApply}>
                <CheckCircle2Icon className="size-4" />
                Apply New Week
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
