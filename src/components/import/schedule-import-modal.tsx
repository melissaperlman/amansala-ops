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
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import type { Booking, Group } from '@/lib/types/database'
import { CATEGORIES } from '@/lib/utils/constants'
import { Loader2Icon, ClipboardPasteIcon, CheckCircle2Icon } from 'lucide-react'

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

interface ScheduleImportModalProps {
  open: boolean
  onClose: () => void
  groups: Group[]
  onImport: (bookings: Partial<Booking>[]) => void
}

export function ScheduleImportModal({
  open,
  onClose,
  groups,
  onImport,
}: ScheduleImportModalProps) {
  const [step, setStep] = useState<1 | 2>(1)
  const [text, setText] = useState('')
  const [selectedGroupId, setSelectedGroupId] = useState<string>('')
  const [parsedBookings, setParsedBookings] = useState<ParsedBooking[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setStep(1)
    setText('')
    setSelectedGroupId('')
    setParsedBookings([])
    setLoading(false)
    setError(null)
  }

  function handleClose() {
    reset()
    onClose()
  }

  async function handleParse() {
    if (!text.trim()) return

    setLoading(true)
    setError(null)

    try {
      const selectedGroup = groups.find((g) => g.id === selectedGroupId)
      const res = await fetch('/api/parse-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          groupName: selectedGroup?.label ?? undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error ?? 'Failed to parse schedule')
      }

      setParsedBookings(data.bookings)
      setStep(2)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Parse failed')
    } finally {
      setLoading(false)
    }
  }

  function handleAddAll() {
    const bookings: Partial<Booking>[] = parsedBookings.map((pb) => ({
      group_id: selectedGroupId || null,
      title: pb.title,
      subtitle: pb.subtitle,
      teacher: pb.teacher,
      room: pb.room,
      start_time: `${pb.start}:00`,
      end_time: `${pb.end}:00`,
      pax: pb.pax,
      notes: pb.notes,
      status: pb.status,
      category: pb.category,
      is_optional: pb.optional,
      price: pb.price,
    }))

    onImport(bookings)
    handleClose()
  }

  return (
    <Dialog open={open} onOpenChange={(val) => !val && handleClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {step === 1 ? 'Import Schedule' : 'Preview Parsed Bookings'}
          </DialogTitle>
          <DialogDescription>
            {step === 1
              ? 'Paste a group schedule and we will extract the bookings using AI.'
              : `${parsedBookings.length} bookings detected. Review before importing.`}
          </DialogDescription>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="import-group">Group</Label>
              <select
                id="import-group"
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="">Auto-detect from text</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label} ({g.pax} pax)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="import-text">
                <ClipboardPasteIcon className="size-4" />
                Paste Schedule
              </Label>
              <Textarea
                id="import-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={`Monday March 23\n07:00 - 08:00  Vinyasa Flow — Meghan — Heaven\n08:15 - 09:00  Breakfast — BF\n...`}
                className="min-h-48 font-mono text-xs"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="max-h-96 overflow-auto rounded-lg border">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-muted/80 backdrop-blur-sm">
                <tr>
                  <th className="px-2 py-1.5 font-medium">Title</th>
                  <th className="px-2 py-1.5 font-medium">Day</th>
                  <th className="px-2 py-1.5 font-medium">Time</th>
                  <th className="px-2 py-1.5 font-medium">Room</th>
                  <th className="px-2 py-1.5 font-medium">Category</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {parsedBookings.map((b, i) => (
                  <tr key={i} className="hover:bg-muted/40">
                    <td className="px-2 py-1.5">
                      <span className="font-medium">{b.title}</span>
                      {b.teacher && (
                        <span className="ml-1 text-muted-foreground">
                          — {b.teacher}
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-muted-foreground">
                      {b.day}
                    </td>
                    <td className="px-2 py-1.5 tabular-nums text-muted-foreground">
                      {b.start}–{b.end}
                    </td>
                    <td className="px-2 py-1.5">{b.room}</td>
                    <td className="px-2 py-1.5">
                      <span className="inline-flex items-center gap-1">
                        <span>{CATEGORIES[b.category]?.icon}</span>
                        <span>{CATEGORIES[b.category]?.label}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <DialogFooter>
          {step === 1 && (
            <Button onClick={handleParse} disabled={!text.trim() || loading}>
              {loading ? (
                <>
                  <Loader2Icon className="size-4 animate-spin" />
                  Parsing...
                </>
              ) : (
                'Parse Schedule'
              )}
            </Button>
          )}
          {step === 2 && (
            <>
              <Button variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button onClick={handleAddAll}>
                <CheckCircle2Icon className="size-4" />
                Add All ({parsedBookings.length})
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
