import type { ReactNode } from 'react'

export const dynamic = 'force-dynamic'

import { Header } from '@/components/layout/header'
import { TabNav } from '@/components/layout/tab-nav'
import { CategoryTabs } from '@/components/layout/category-tabs'
import { GroupFilterBar } from '@/components/layout/group-filter-bar'
import { FilterBar } from '@/components/layout/filter-bar'

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Sticky header block */}
      <div className="sticky top-0 z-20">
        <Header />
        <TabNav />
      </div>

      {/* Filter bars */}
      <div className="sticky top-[105px] z-10">
        <CategoryTabs />
        <GroupFilterBar />
        <FilterBar />
      </div>

      {/* Main content */}
      <main className="flex-1 px-8 py-4">{children}</main>
    </div>
  )
}
