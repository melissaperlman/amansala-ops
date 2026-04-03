export const dynamic = 'force-dynamic'

import type { Metadata } from 'next'
import { DM_Sans, Playfair_Display } from 'next/font/google'
import { Suspense } from 'react'

import { TooltipProvider } from '@/components/ui/tooltip'
import { Toaster } from '@/components/ui/sonner'
import { SupabaseProvider } from '@/providers/supabase-provider'
import { FilterProvider } from '@/providers/filter-provider'
import { RealtimeProvider } from '@/providers/realtime-provider'

import './globals.css'

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
})

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-heading',
})

export const metadata: Metadata = {
  title: 'Amansala Ops',
  description: 'Room schedule and operations management for Amansala',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f5f3ef] font-sans text-[#1a1a1a]">
        <SupabaseProvider>
          <RealtimeProvider>
            <TooltipProvider>
              <Suspense>
                <FilterProvider>{children}</FilterProvider>
              </Suspense>
            </TooltipProvider>
          </RealtimeProvider>
        </SupabaseProvider>
        <Toaster />
      </body>
    </html>
  )
}
