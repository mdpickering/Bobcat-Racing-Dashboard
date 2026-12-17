import { Suspense } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import DemoLinkGuard from '@/components/demo/DemoLinkGuard'
import { DEMO_PROFILE } from '@/lib/demo/sampleData'

// Public, read-only demo of the dashboard. No login and no database: this layout never creates a Supabase client,
// and middleware.ts lets /demo through without a session. Everything shown comes from lib/demo/sampleData.ts.
// It may be framed by the portfolio site only (see the /demo headers in next.config.js).
export const metadata = {
  title: 'Demo',
  robots: { index: false, follow: false },
}

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <DemoLinkGuard>
      <div data-workspace="engineering" className="flex h-screen overflow-hidden bg-bg text-text-primary">
        <div className="hidden md:block">
          <Suspense>
            <Sidebar profile={DEMO_PROFILE} workspace="engineering" available={['engineering']} navLevel="admin" />
          </Suspense>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-16 flex-shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 md:px-6">
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-qu-gold px-2 py-0.5 text-2xs font-bold uppercase tracking-wider text-qu-navy">Demo</span>
              <span className="text-text-secondary">Sample data only. Names, tasks and dates are made up.</span>
            </div>
          </div>
          <main id="main-content" tabIndex={-1} className="flex-1 overflow-y-auto overscroll-contain scrollbar-thin p-4 outline-none md:p-6">
            {children}
          </main>
        </div>
      </div>
    </DemoLinkGuard>
  )
}
