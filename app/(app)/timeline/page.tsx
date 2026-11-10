import { createClient } from '@/lib/supabase/server'
import { listTimelineColumns, listTimelineMilestones } from '@/lib/supabase/queries/timeline'
import { listSubsystems } from '@/lib/supabase/queries/subsystems'
import { canManageOperations } from '@/lib/permissions/roles'
import { PLAN_END, daysUntil, formatDay, todayInEastern } from '@/lib/buildPlan'
import { PLAN_TASKS } from '@/lib/buildPlanData'
import type { Profile } from '@/types/user'
import BuildPlanChart from '@/components/timeline/BuildPlanChart'
import BuildPlanTable from '@/components/timeline/BuildPlanTable'
import TimelineGrid from '@/components/timeline/TimelineGrid'
import TimelineToolbar from '@/components/timeline/TimelineToolbar'
import ErrorState from '@/components/ui/ErrorState'
import MetricStrip from '@/components/ui/MetricStrip'
import PageHeader from '@/components/ui/PageHeader'
import PrintButton from '@/components/ui/PrintButton'
import Tabs from '@/components/ui/Tabs'

export const metadata = { title: 'Timeline' }
// "today" on the chart must be today, not the day the page was built
export const dynamic = 'force-dynamic'

export default async function TimelinePage({ searchParams }: { searchParams: { [key: string]: string | undefined } }) {
  // The build plan (the day-by-day chart) is the first thing on this page; the per-subsystem milestone table is its own tab.
  const view = searchParams.view === 'master' ? 'master' : 'plan'
  const tabs = (
    <Tabs
      label="Timeline views"
      tabs={[
        { label: 'Build plan', href: '/timeline', active: view === 'plan' },
        { label: 'Subsystem milestones', href: '/timeline?view=master', active: view === 'master' },
      ]}
    />
  )

  if (view === 'plan') {
    const todayKey = todayInEastern()
    const toGo = daysUntil(todayKey, PLAN_END)
    const critical = PLAN_TASKS.filter((t) => t.priority === 'Critical').length
    const noOwner = PLAN_TASKS.filter((t) => !t.owner || t.owner === 'Unassigned').length
    return (
      <div>
        <PageHeader title="Build plan" description="The work that gets the car on four wheels. Thanksgiving week is off campus." actions={<PrintButton />}>
          <div className="print:hidden">{tabs}</div>
        </PageHeader>
        <MetricStrip
          className="mb-5"
          metrics={[
            toGo >= 0
              ? { label: 'Days to four wheels', value: String(toGo), hint: `Review and photos on ${formatDay(PLAN_END)}` }
              : { label: 'Four-wheel review', value: 'Passed', hint: formatDay(PLAN_END) },
            { label: 'Tasks', value: String(PLAN_TASKS.length) },
            { label: 'Critical', value: String(critical), hint: 'Must finish for the milestone', tone: critical > 0 ? 'danger' : undefined },
            { label: 'No owner yet', value: String(noOwner), tone: noOwner > 0 ? 'warning' : 'success' },
          ]}
        />
        <BuildPlanChart tasks={PLAN_TASKS} todayKey={todayKey} />
        <div className="mt-6 break-before-page">
          <h2 className="mb-2 text-xs font-semibold text-text-primary">All tasks, soonest due first</h2>
          <BuildPlanTable tasks={PLAN_TASKS} todayKey={todayKey} />
        </div>
      </div>
    )
  }

  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const { data: profileRow } = await supabase.from('profiles').select('*').eq('id', user!.id).single()
  const profile = profileRow as Profile
  // The timeline components' "isCtoOrAdmin" prop means "may edit every cell and the column
  // structure", which now also covers the COO (migration 0028).
  const userIsCtoOrAdmin = canManageOperations(profile)

  const [subsystems, { data: leadRows }] = await Promise.all([
    listSubsystems(supabase),
    supabase.from('subsystem_members').select('subsystem_id').eq('user_id', profile.id).eq('is_lead', true),
  ])
  const ledSubsystemIds = new Set((leadRows ?? []).map((r) => r.subsystem_id as string))

  let activeColumns, allColumns, milestones
  try {
    ;[activeColumns, allColumns, milestones] = await Promise.all([
      listTimelineColumns(supabase),
      userIsCtoOrAdmin ? listTimelineColumns(supabase, true) : listTimelineColumns(supabase),
      listTimelineMilestones(supabase),
    ])
  } catch {
    return <ErrorState message="Could not load the timeline." />
  }

  return (
    <div>
      <PageHeader
        title="Subsystem milestones"
        description="Shared build timeline with per-subsystem milestone cells."
        actions={<TimelineToolbar isCtoOrAdmin={userIsCtoOrAdmin} allColumns={allColumns} />}
      >
        {tabs}
      </PageHeader>
      <TimelineGrid columns={activeColumns} subsystems={subsystems} milestones={milestones} canEditSubsystemIds={ledSubsystemIds} isCtoOrAdmin={userIsCtoOrAdmin} />
    </div>
  )
}
