'use client'

import { useState } from 'react'
import type { Group } from '@/lib/types/database'
import { GROUP_PALETTE } from '@/lib/utils/constants'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

export type GroupFormData = {
  label: string
  short_name: string
  slug: string
  color: string
  pax: number
  arrival_date: string
  departure_date: string
}

interface GroupDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial?: Group | null
  onSave: (data: GroupFormData) => Promise<void>
  title: string
}

export function GroupDialog({ open, onOpenChange, initial, onSave, title }: GroupDialogProps) {
  const [form, setForm] = useState<GroupFormData>({
    label: initial?.label ?? '',
    short_name: initial?.short_name ?? '',
    slug: initial?.slug ?? '',
    color: initial?.color ?? GROUP_PALETTE[0],
    pax: initial?.pax ?? 0,
    arrival_date: initial?.arrival_date ?? '',
    departure_date: initial?.departure_date ?? '',
  })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    await onSave(form)
    setSaving(false)
    onOpenChange(false)
  }

  const update = <K extends keyof GroupFormData>(key: K, value: GroupFormData[K]) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value }
      // Auto-generate slug from label
      if (key === 'label') {
        next.slug = (value as string)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
      }
      return next
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Group Name</Label>
            <Input
              value={form.label}
              onChange={(e) => update('label', e.target.value)}
              placeholder="e.g. Meghan Kinsey Retreat"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Short Name</Label>
              <Input
                value={form.short_name}
                onChange={(e) => update('short_name', e.target.value)}
                placeholder="e.g. MK"
              />
            </div>
            <div className="space-y-2">
              <Label>Pax</Label>
              <Input
                type="number"
                min={0}
                value={form.pax}
                onChange={(e) => update('pax', parseInt(e.target.value) || 0)}
              />
            </div>
          </div>

          {/* Color picker */}
          <div className="space-y-2">
            <Label>Color</Label>
            <div className="flex flex-wrap gap-2">
              {GROUP_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => update('color', c)}
                  className={cn(
                    'size-7 rounded-full border-2 transition-transform hover:scale-110',
                    form.color === c
                      ? 'border-[#1a1a1a] scale-110'
                      : 'border-transparent',
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Arrival Date</Label>
              <Input
                type="date"
                value={form.arrival_date}
                onChange={(e) => update('arrival_date', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Departure Date</Label>
              <Input
                type="date"
                value={form.departure_date}
                onChange={(e) => update('departure_date', e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !form.label.trim()}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
