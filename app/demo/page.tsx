import Link from 'next/link'
import { getDemoDashboard } from '@/lib/demo/sampleData'
import PageHeader from '@/components/ui/PageHeader'
import SectionHeader from '@/components/ui/SectionHeader'
import Panel from '@/components/ui/Panel'
import TaskGroup from '@/components/dashboard/TaskListWidget'
import CompetitionCountdown from '@/components/dashboard/CompetitionCountdown'
import SubsystemInfoWidget from '@/components/dashboard/SubsystemInfoWidget'
import NotificationsWidget from '@/components/dashboard/NotificationsWidget'
import KpiCard from '@/components/dashboard/KpiCard'
import PlanningGapsWidget from '@/components/dashboard/PlanningGapsWidget'
import SubsystemProgressGrid from '@/components/dashboard/SubsystemProgressGrid'
import UpcomingTimeline from '@/components/dashboard/UpcomingTimeline'
import { daysUntil } from '@/lib/format'

export const metadata = { title: 'Dashboard demo' }
// Rebuilt once a day so the relative sample dates (due in 2 days, 118 days to competition…) stay current.
export const revalidate = 86400

// The team-wide dashboard (the view the COO/CTO sees), drawn with the same widgets as app/(app)/dashboard/page.tsx
// but fed sample data.
export default function DemoDashboardPage() {
  const data = getDemoDashboard()
  const { counts } = data
  const days = daysUntil(data.competition.competition_date)
  const sum = (pick: (s: (typeof data.subsystems)[number]) => number) => data.subsystems.reduce((n, s) => n + pick(s), 0)

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Welcome back, Demo Viewer" description="Full operational overview" />

      <section aria-label="Key figures" className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard label="Overdue tasks" value={String(counts.overdue)} tone="danger" hint={`In ${counts.overdueSubsystems} subsystems`} hintTone="danger" href="/demo" />
        <KpiCard label="Due in 7 days" value={String(counts.dueSoon)} tone="warning" hint={`${counts.noDeadline} undated tasks`} hintTone="warning" href="/demo" />
        <KpiCard label="Blocked" value={String(counts.blocked)} tone="danger" hint="Needs unblocking" hintTone="danger" />
        <KpiCard label="Days to competition" value={days !== null ? String(Math.max(days, 0)) : '—'} hint={data.competition.competition_name ?? ''} hintTone="brand" />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section aria-label="Subsystem progress">
            <SectionHeader
              title="Subsystem progress"
              description="Finished tasks out of all tasks, with what needs action."
              actions={
                <Link href="/subsystems" className="touch-target inline-flex items-center text-xs text-accent-blue hover:underline">
                  All subsystems
                </Link>
              }
            />
            <SubsystemProgressGrid subsystems={data.subsystems} />
          </section>

          <PlanningGapsWidget
            scopeLabel="Across every subsystem."
            rows={[
              { label: 'Overdue and nobody owns them', count: sum((s) => s.overdueUnassigned), href: '/operations/deadlines', tone: 'danger' },
              { label: 'Open tasks with no owner', count: sum((s) => s.unassigned), href: '/operations/deadlines', tone: 'warning' },
              { label: 'Open tasks with no deadline', count: sum((s) => s.noDeadline), href: '/operations/deadlines', tone: 'warning' },
            ]}
          />

          <section aria-label="Needs attention">
            <SectionHeader title="Needs your attention" />
            <div className="space-y-4">
              <TaskGroup title="Overdue" tasks={data.overdueTasks} />
              <TaskGroup title="Due in the next 7 days" tasks={data.dueSoonTasks} />
              <TaskGroup title="Blocked" tasks={data.blockedTasks} />
              <TaskGroup title="In review" tasks={data.reviewTasks} />
            </div>
          </section>
        </div>

        <aside aria-label="Upcoming, season and activity" className="space-y-6">
          <Panel className="p-4">
            <SectionHeader title="Upcoming" />
            <UpcomingTimeline items={data.upcoming} />
          </Panel>
          <Panel className="divide-y divide-border">
            <div className="p-4">
              <SectionHeader title="Season" />
              <CompetitionCountdown competition={data.competition} />
            </div>
            <div className="p-4">
              <SectionHeader title="Your subsystems" />
              <SubsystemInfoWidget memberships={data.mySubsystems} />
            </div>
            <div className="p-4">
              <SectionHeader title="Notifications" />
              <NotificationsWidget notifications={data.notifications} />
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  )
}
