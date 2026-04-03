'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import type { Booking, BookingCategory, BookingStatus, Group } from '@/lib/types/database'
import { ROOMS, CATEGORIES, CATEGORY_ORDER } from '@/lib/utils/constants'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Trash2 } from 'lucide-react'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Generate time options in 15-min intervals from 05:00 to 23:00. */
function generateTimeOptions(): Array<{ value: string; label: string }> {
  const options: Array<{ value: string; label: string }> = []
  for (let h = 5; h <= 23; h++) {
    for (let m = 0; m < 60; m += 15) {
      const value = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`
      const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h
      const period = h >= 12 ? 'PM' : 'AM'
      const label = `${hour12}:${String(m).padStart(2, '0')} ${period}`
      options.push({ value, label })
    }
  }
  return options
}

const TIME_OPTIONS = generateTimeOptions()

/** Generate date options +/- 14 days from today. */
function generateDateOptions(): Array<{ value: string; label: string }> {
  const options: Array<{ value: string; label: string }> = []
  const now = new Date()
  for (let offset = -14; offset <= 14; offset++) {
    const d = new Date(now)
    d.setDate(d.getDate() + offset)
    const iso = d.toISOString().slice(0, 10)
    const label = d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
    options.push({ value: iso, label })
  }
  return options
}

const MEAL_LOCATIONS = [
  'Inside',
  'Lower Deck',
  'Upper Deck',
  'Pool Deck',
  'Poolside',
] as const

const STATUS_OPTIONS: Array<{ value: BookingStatus; label: string }> = [
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'requested', label: 'Requested' },
  { value: 'conflict', label: 'Conflict' },
]

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface BookingModalProps {
  open: boolean
  bookingId?: string | null
  defaultDate?: string
  defaultRoom?: string
  onClose: () => void
  onSave: (booking: Partial<Booking>) => void
  onDelete?: (id: string) => void
  groups: Group[]
}

interface FormState {
  title: string
  teacher: string
  date: string
  room: string
  start_time: string
  end_time: string
  pax: number
  notes: string
  group_ids: string[]
  category: BookingCategory
  location: string
  status: BookingStatus
  is_included: boolean
  is_optional: boolean
  price: string
  cost_pp: number
  price_pp: number
}

const DEFAULT_FORM: FormState = {
  title: '',
  teacher: '',
  date: new Date().toISOString().slice(0, 10),
  room: '',
  start_time: '09:00:00',
  end_time: '10:00:00',
  pax: 0,
  notes: '',
  group_ids: [],
  category: 'classes',
  location: '',
  status: 'confirmed',
  is_included: true,
  is_optional: false,
  price: '',
  cost_pp: 0,
  price_pp: 0,
}

export function BookingModal({
  open,
  bookingId,
  defaultDate,
  defaultRoom,
  onClose,
  onSave,
  onDelete,
  groups,
}: BookingModalProps) {
  const isEditing = !!bookingId
  const dateOptions = useMemo(generateDateOptions, [])

  const [form, setForm] = useState<FormState>({
    ...DEFAULT_FORM,
    date: defaultDate ?? DEFAULT_FORM.date,
    room: defaultRoom ?? DEFAULT_FORM.room,
  })

  // Reset form when modal opens
  useEffect(() => {
    if (open && !bookingId) {
      setForm({
        ...DEFAULT_FORM,
        date: defaultDate ?? DEFAULT_FORM.date,
        room: defaultRoom ?? DEFAULT_FORM.room,
      })
    }
  }, [open, bookingId, defaultDate, defaultRoom])

  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }))
    },
    []
  )

  const toggleGroup = useCallback((groupId: string) => {
    setForm((prev) => ({
      ...prev,
      group_ids: prev.group_ids.includes(groupId)
        ? prev.group_ids.filter((id) => id !== groupId)
        : [...prev.group_ids, groupId],
    }))
  }, [])

  const handleSave = () => {
    if (!form.title.trim()) return

    const booking: Partial<Booking> = {
      title: form.title,
      teacher: form.teacher,
      date: form.date,
      room: form.room,
      start_time: form.start_time,
      end_time: form.end_time,
      pax: form.pax,
      notes: form.notes,
      category: form.category,
      location: form.location,
      status: form.status,
      is_optional: form.is_optional,
      price: form.price,
      cost_pp: form.cost_pp,
      price_pp: form.price_pp,
      group_id: form.group_ids.length === 1 ? form.group_ids[0] : null,
    }

    if (bookingId) {
      booking.id = bookingId
    }

    onSave(booking)
  }

  const handleDelete = () => {
    if (bookingId && onDelete) {
      onDelete(bookingId)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg sm:max-w-xl" showCloseButton>
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Booking' : 'New Booking'}
          </DialogTitle>
        </DialogHeader>

        <div className="flex max-h-[70vh] flex-col gap-4 overflow-y-auto py-1">
          {/* Title */}
          <fieldset className="flex flex-col gap-1.5">
            <Label htmlFor="bm-title">Title *</Label>
            <Input
              id="bm-title"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="e.g. Vinyasa Flow"
              required
            />
          </fieldset>

          {/* Teacher */}
          <fieldset className="flex flex-col gap-1.5">
            <Label htmlFor="bm-teacher">Teacher</Label>
            <Input
              id="bm-teacher"
              value={form.teacher}
              onChange={(e) => set('teacher', e.target.value)}
              placeholder="Teacher name"
              list="bm-teachers"
            />
            <datalist id="bm-teachers">
              <option value="Meghan Kinsey" />
              <option value="Sam Applebee" />
              <option value="I Am Woman" />
              <option value="Melissa" />
              <option value="Gudrun" />
              <option value="Alyssa" />
              <option value="Gudrun & Alyssa" />
              <option value="Yolanda" />
              <option value="Kun" />
              <option value="Sergio" />
              <option value="Fernando" />
            </datalist>
          </fieldset>

          {/* Day + Room row */}
          <div className="grid grid-cols-2 gap-3">
            <fieldset className="flex flex-col gap-1.5">
              <Label htmlFor="bm-date">Day</Label>
              <select
                id="bm-date"
                value={form.date}
                onChange={(e) => set('date', e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {dateOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </fieldset>

            <fieldset className="flex flex-col gap-1.5">
              <Label htmlFor="bm-room">Room</Label>
              <select
                id="bm-room"
                value={form.room}
                onChange={(e) => set('room', e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="">Select room...</option>
                {ROOMS.map((room) => (
                  <option key={room} value={room}>
                    {room}
                  </option>
                ))}
              </select>
            </fieldset>
          </div>

          {/* Start Time + End Time row */}
          <div className="grid grid-cols-2 gap-3">
            <fieldset className="flex flex-col gap-1.5">
              <Label htmlFor="bm-start">Start Time</Label>
              <select
                id="bm-start"
                value={form.start_time}
                onChange={(e) => set('start_time', e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {TIME_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </fieldset>

            <fieldset className="flex flex-col gap-1.5">
              <Label htmlFor="bm-end">End Time</Label>
              <select
                id="bm-end"
                value={form.end_time}
                onChange={(e) => set('end_time', e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {TIME_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </fieldset>
          </div>

          {/* Pax */}
          <fieldset className="flex flex-col gap-1.5">
            <Label htmlFor="bm-pax">Pax</Label>
            <Input
              id="bm-pax"
              type="number"
              min={0}
              value={form.pax || ''}
              onChange={(e) => set('pax', parseInt(e.target.value, 10) || 0)}
              placeholder="0"
            />
          </fieldset>

          {/* Notes */}
          <fieldset className="flex flex-col gap-1.5">
            <Label htmlFor="bm-notes">Notes</Label>
            <Textarea
              id="bm-notes"
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
              placeholder="Setup notes, special instructions..."
            />
          </fieldset>

          {/* Group multi-select */}
          <fieldset className="flex flex-col gap-1.5">
            <Label>Group</Label>
            <div className="flex flex-wrap gap-1.5">
              {groups.map((group) => {
                const selected = form.group_ids.includes(group.id)
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors"
                    style={{
                      backgroundColor: selected ? `${group.color}20` : 'transparent',
                      borderColor: selected ? group.color : '#e8e4df',
                      color: selected ? group.color : '#8a8278',
                    }}
                  >
                    <span
                      className="inline-block size-2 rounded-full"
                      style={{ backgroundColor: group.color }}
                    />
                    {group.short_name || group.label}
                  </button>
                )
              })}
            </div>
          </fieldset>

          {/* Category */}
          <fieldset className="flex flex-col gap-1.5">
            <Label htmlFor="bm-category">Category</Label>
            <select
              id="bm-category"
              value={form.category}
              onChange={(e) => set('category', e.target.value as BookingCategory)}
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {CATEGORY_ORDER.map((key) => (
                <option key={key} value={key}>
                  {CATEGORIES[key].icon} {CATEGORIES[key].label}
                </option>
              ))}
            </select>
          </fieldset>

          {/* Location (meals only) */}
          {form.category === 'meals' && (
            <fieldset className="flex flex-col gap-1.5">
              <Label htmlFor="bm-location">Location</Label>
              <select
                id="bm-location"
                value={form.location}
                onChange={(e) => set('location', e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="">Select location...</option>
                {MEAL_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </fieldset>
          )}

          {/* Status */}
          <fieldset className="flex flex-col gap-1.5">
            <Label htmlFor="bm-status">Status</Label>
            <select
              id="bm-status"
              value={form.status}
              onChange={(e) => set('status', e.target.value as BookingStatus)}
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </fieldset>

          {/* Checkboxes */}
          <div className="flex flex-col gap-3">
            <label className="flex items-center gap-2.5 text-sm">
              <Checkbox
                checked={form.is_included}
                onCheckedChange={(checked) =>
                  set('is_included', checked === true)
                }
                className="data-checked:border-emerald-600 data-checked:bg-emerald-600"
              />
              <span className="text-emerald-700">Included in retreat</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm">
              <Checkbox
                checked={form.is_optional}
                onCheckedChange={(checked) =>
                  set('is_optional', checked === true)
                }
                className="data-checked:border-amber-600 data-checked:bg-amber-600"
              />
              <span className="text-amber-700">Optional (add-on)</span>
            </label>

            {form.is_optional && (
              <fieldset className="ml-7 flex flex-col gap-1.5">
                <Label htmlFor="bm-price">Price</Label>
                <Input
                  id="bm-price"
                  value={form.price}
                  onChange={(e) => set('price', e.target.value)}
                  placeholder="e.g. $85 USD"
                />
              </fieldset>
            )}
          </div>

          {/* Tour cost/price fields */}
          {form.category === 'tours' && (
            <div className="grid grid-cols-2 gap-3">
              <fieldset className="flex flex-col gap-1.5">
                <Label htmlFor="bm-costpp">Cost per person (MXN)</Label>
                <Input
                  id="bm-costpp"
                  type="number"
                  min={0}
                  value={form.cost_pp || ''}
                  onChange={(e) =>
                    set('cost_pp', parseInt(e.target.value, 10) || 0)
                  }
                  placeholder="0"
                />
              </fieldset>

              <fieldset className="flex flex-col gap-1.5">
                <Label htmlFor="bm-pricepp">Price per person (USD)</Label>
                <Input
                  id="bm-pricepp"
                  type="number"
                  min={0}
                  value={form.price_pp || ''}
                  onChange={(e) =>
                    set('price_pp', parseInt(e.target.value, 10) || 0)
                  }
                  placeholder="0"
                />
              </fieldset>
            </div>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="sm:justify-between">
          <div className="flex items-center gap-2">
            {isEditing && onDelete && (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
              >
                <Trash2 className="size-3.5" />
                Delete
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={!form.title.trim()}
              className="bg-[#1a1a1a] text-white hover:bg-[#333]"
            >
              Save Booking
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
