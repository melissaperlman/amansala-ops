'use client'

import { useRef, useState, useEffect } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useCurrentUser } from '@/hooks/use-current-user'
import { useSupabase } from '@/providers/supabase-provider'

export function Header() {
  const { user, profile } = useCurrentUser()
  const supabase = useSupabase()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const displayName = profile?.display_name || user?.email || ''
  const initials = displayName
    .split(/[\s@]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('')
  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [menuOpen])

  return (
    <header className="flex items-center justify-between border-b border-[#e8e4df] bg-white px-8 py-4">
      {/* Logo + week label */}
      <div className="flex items-center gap-4">
        <div className="rounded-xl bg-[#3a5a40] px-4 py-3">
          <Image
            src="/images/amansala-logo.png"
            alt="Amansala"
            width={160}
            height={56}
            className="h-12 w-auto"
            priority
          />
        </div>
        <span className="text-sm text-[#9a9490]">
          {formatCurrentWeek()}
        </span>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-3">
        <Button
          className="rounded-lg bg-[#4a8c5c] px-4 py-2 text-sm font-medium text-white hover:bg-[#3d7a4e]"
        >
          + Import
        </Button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#4a8c5c]"
          >
            <Avatar size="default">
              {avatarUrl && <AvatarImage src={avatarUrl} alt={displayName} />}
              <AvatarFallback>{initials || '?'}</AvatarFallback>
            </Avatar>
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 min-w-[200px] rounded-lg bg-white p-1 shadow-lg ring-1 ring-black/10">
              <div className="px-3 py-2 text-xs font-medium text-muted-foreground">
                {displayName}
              </div>
              <div className="my-1 h-px bg-border" />
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm text-[#1a1a1a] hover:bg-accent"
              >
                <LogOut className="size-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

/** Returns a formatted string like "Mar 30 - Apr 5, 2026" for the current week. */
function formatCurrentWeek(): string {
  const now = new Date()
  const dayOfWeek = now.getDay()
  // Start on Monday
  const monday = new Date(now)
  monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7))
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)

  const fmt = (d: Date) =>
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  const year = sunday.getFullYear()
  return `${fmt(monday)} – ${fmt(sunday)}, ${year}`
}
