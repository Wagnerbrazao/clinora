import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { PageLoader } from '@/components/ui'
import { MobileTabBar, SubNav } from './shell/MobileNav'
import { Rail } from './shell/Rail'
import { Sidebar } from './shell/Sidebar'
import { Topbar } from './shell/Topbar'

export function AppLayout() {
  return (
    <div className="flex h-full">
      <Rail />
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="scrollbar-thin flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1400px] px-4 pt-5 pb-24 md:px-8 md:py-8">
            <SubNav />
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
      <MobileTabBar />
    </div>
  )
}
