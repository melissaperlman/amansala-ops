'use client'

import { useCallback, useState } from 'react'
import { useGroups } from '@/hooks/use-groups'
import type { Group } from '@/lib/types/database'
import { formatDayShort } from '@/lib/utils/time'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { GroupDialog, type GroupFormData } from '@/components/groups/group-dialog'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Group status helpers
// ---------------------------------------------------------------------------

function getGroupStatus(
  group: Group,
): { label: string; className: string } {
  const today = new Date().toISOString().slice(0, 10)

  if (group.is_archived) {
    return { label: 'Archived', className: 'bg-[#f5f0eb] text-[#9a9490]' }
  }
  if (group.departure_date && group.departure_date <= today) {
    return { label: 'Departed', className: 'bg-[#fce4ec] text-[#c62828]' }
  }
  if (
    group.departure_date &&
    group.departure_date > today &&
    group.arrival_date &&
    group.arrival_date <= today
  ) {
    // Departing within 2 days?
    const depDate = new Date(group.departure_date + 'T12:00:00')
    const diff = (depDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    if (diff <= 2) {
      return { label: 'Departing', className: 'bg-[#fff9c4] text-[#827717]' }
    }
    return { label: 'Active', className: 'bg-[#d1fae5] text-[#065f46]' }
  }
  return { label: 'Active', className: 'bg-[#d1fae5] text-[#065f46]' }
}

// ---------------------------------------------------------------------------
// Groups Page
// ---------------------------------------------------------------------------

export default function GroupsPage() {
  const {
    groups,
    archivedGroups,
    loading,
    createGroup,
    updateGroup,
    archiveGroup,
    restoreGroup,
  } = useGroups({ includeArchived: false })

  const [showCreate, setShowCreate] = useState(false)
  const [editingGroup, setEditingGroup] = useState<Group | null>(null)

  const handleCreate = useCallback(
    async (data: GroupFormData) => {
      await createGroup({
        label: data.label,
        short_name: data.short_name,
        slug: data.slug,
        color: data.color,
        pax: data.pax,
        arrival_date: data.arrival_date || null,
        departure_date: data.departure_date || null,
        is_archived: false,
      })
    },
    [createGroup],
  )

  const handleEdit = useCallback(
    async (data: GroupFormData) => {
      if (!editingGroup) return
      await updateGroup(editingGroup.id, {
        label: data.label,
        short_name: data.short_name,
        slug: data.slug,
        color: data.color,
        pax: data.pax,
        arrival_date: data.arrival_date || null,
        departure_date: data.departure_date || null,
      })
      setEditingGroup(null)
    },
    [editingGroup, updateGroup],
  )

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48 rounded-lg" />
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
    )
  }

  const allGroups = [...groups, ...archivedGroups]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-xl font-semibold text-[#1a1a1a]">
            Groups
          </h1>
          <p className="mt-1 text-sm text-[#9a9490]">
            Manage retreat groups and their details.
          </p>
        </div>
        <Button
          className="bg-[#4a8c5c] text-white hover:bg-[#3d7a4e]"
          onClick={() => setShowCreate(true)}
        >
          + Create Group
        </Button>
      </div>

      {/* Empty state */}
      {allGroups.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <span className="text-5xl">&#127758;</span>
          <h2 className="mt-4 text-lg font-semibold text-[#1a1a1a]">
            No groups yet
          </h2>
          <p className="mt-1 text-sm text-[#9a9490]">
            Create your first retreat group to get started.
          </p>
        </div>
      )}

      {/* Active groups */}
      <div className="space-y-3">
        {groups.map((g) => {
          const status = getGroupStatus(g)
          const dateRange =
            g.arrival_date && g.departure_date
              ? `${formatDayShort(g.arrival_date)} - ${formatDayShort(g.departure_date)}`
              : 'No dates set'

          return (
            <div
              key={g.id}
              className="flex items-center justify-between rounded-xl border border-[#e8e4df] bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <span
                  className="inline-block size-4 rounded-full"
                  style={{ backgroundColor: g.color }}
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#1a1a1a]">
                      {g.label}
                    </span>
                    {g.short_name && (
                      <span className="text-xs text-[#9a9490]">({g.short_name})</span>
                    )}
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold',
                        status.className,
                      )}
                    >
                      {status.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#9a9490]">
                    {g.pax} pax &middot; {dateRange}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingGroup(g)}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-[#9a9490] hover:text-[#c62828]"
                  onClick={() => archiveGroup(g.id)}
                >
                  Archive
                </Button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Archived groups */}
      {archivedGroups.length > 0 && (
        <div className="mt-8 space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[#9a9490]">
            Archived ({archivedGroups.length})
          </h2>
          {archivedGroups.map((g) => {
            const dateRange =
              g.arrival_date && g.departure_date
                ? `${formatDayShort(g.arrival_date)} - ${formatDayShort(g.departure_date)}`
                : 'No dates set'

            return (
              <div
                key={g.id}
                className="flex items-center justify-between rounded-xl border border-[#e8e4df]/60 bg-white p-4 opacity-60 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="inline-block size-4 rounded-full"
                    style={{ backgroundColor: g.color }}
                  />
                  <div>
                    <span className="text-sm font-medium text-[#9a9490]">
                      {g.label}
                    </span>
                    <p className="mt-0.5 text-xs text-[#9a9490]">
                      {g.pax} pax &middot; {dateRange}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => restoreGroup(g.id)}
                >
                  Restore
                </Button>
              </div>
            )
          })}
        </div>
      )}

      {/* Create dialog */}
      <GroupDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        onSave={handleCreate}
        title="Create Group"
      />

      {/* Edit dialog */}
      {editingGroup && (
        <GroupDialog
          open={!!editingGroup}
          onOpenChange={(open) => {
            if (!open) setEditingGroup(null)
          }}
          initial={editingGroup}
          onSave={handleEdit}
          title="Edit Group"
        />
      )}
    </div>
  )
}
