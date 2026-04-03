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
import type { Group, TransportArrival } from '@/lib/types/database'
import {
  Loader2Icon,
  PlaneIcon,
  CheckCircle2Icon,
} from 'lucide-react'

interface ParsedArrival {
  firstName: string
  lastName: string
  room: string
  flight: string
  date: string
  time: string
  airport: string
  driver: string
  rate: number
  notes: string
}

interface TransportImportModalProps {
  open: boolean
  onClose: () => void
  groups: Group[]
  onImport: (arrivals: Partial<TransportArrival>[]) => void
}

export function TransportImportModal({
  open,
  onClose,
  groups,
  onImport,
}: TransportImportModalProps) {
  const [step, setStep] = useState<1 | 2>(1)
  const [text, setText] = useState('')
  const [selectedGroupId, setSelectedGroupId] = useState<string>('')
  const [parsedArrivals, setParsedArrivals] = useState<ParsedArrival[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setStep(1)
    setText('')
    setSelectedGroupId('')
    setParsedArrivals([])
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
      const res = await fetch('/api/parse-transport', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          groupId: selectedGroupId || undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error ?? 'Failed to parse transport data')
      }

      setParsedArrivals(data.arrivals)
      setStep(2)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Parse failed')
    } finally {
      setLoading(false)
    }
  }

  function handleImportAll() {
    const arrivals: Partial<TransportArrival>[] = parsedArrivals.map((pa) => ({
      group_id: selectedGroupId || undefined,
      first_name: pa.firstName,
      last_name: pa.lastName,
      room: pa.room,
      flight: pa.flight,
      date: pa.date,
      time: pa.time || null,
      airport: pa.airport,
      driver: pa.driver,
      rate: pa.rate,
      notes: pa.notes,
    }))

    onImport(arrivals)
    handleClose()
  }

  return (
    <Dialog open={open} onOpenChange={(val) => !val && handleClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {step === 1 ? 'Import Transport' : 'Preview Arrivals'}
          </DialogTitle>
          <DialogDescription>
            {step === 1
              ? 'Paste CSV or tab-separated transport data with headers.'
              : `${parsedArrivals.length} arrivals detected. Review before importing.`}
          </DialogDescription>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="transport-group">Group</Label>
              <select
                id="transport-group"
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="">Select group...</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label} ({g.pax} pax)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="transport-text">
                <PlaneIcon className="size-4" />
                Paste Transport Data
              </Label>
              <Textarea
                id="transport-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={`First Name\tLast Name\tRoom\tFlight\tDate\tTime\tAirport\tDriver\tRate\tNotes\nJane\tDoe\t204\tAA1234\t2026-03-21\t14:30\tCUN\tMiguel\t800\t`}
                className="min-h-40 font-mono text-xs"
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
                  <th className="px-2 py-1.5 font-medium">Name</th>
                  <th className="px-2 py-1.5 font-medium">Room</th>
                  <th className="px-2 py-1.5 font-medium">Flight</th>
                  <th className="px-2 py-1.5 font-medium">Date</th>
                  <th className="px-2 py-1.5 font-medium">Time</th>
                  <th className="px-2 py-1.5 font-medium">Airport</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {parsedArrivals.map((a, i) => (
                  <tr key={i} className="hover:bg-muted/40">
                    <td className="px-2 py-1.5 font-medium">
                      {a.firstName} {a.lastName}
                    </td>
                    <td className="px-2 py-1.5">{a.room}</td>
                    <td className="px-2 py-1.5 font-mono">{a.flight}</td>
                    <td className="px-2 py-1.5 tabular-nums">{a.date}</td>
                    <td className="px-2 py-1.5 tabular-nums">{a.time}</td>
                    <td className="px-2 py-1.5">{a.airport}</td>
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
                'Parse Transport'
              )}
            </Button>
          )}
          {step === 2 && (
            <>
              <Button variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button onClick={handleImportAll}>
                <CheckCircle2Icon className="size-4" />
                Import All ({parsedArrivals.length})
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
