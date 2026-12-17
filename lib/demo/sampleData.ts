// Made-up sample data for the public demo (/demo). Nothing here comes from the database: names, tasks and numbers are
// invented so the dashboard can be shown to anyone without a login and without touching team data. Dates are built
// relative to "now" so the demo never looks stale.
import type { AppNotification, CompetitionSettings, SubsystemMember, Task, TaskPriority, TaskStatus } from '@/types/database'
import type { SubsystemProgress, UpcomingItem } from '@/lib/supabase/queries/overview'
import type { Profile } from '@/types/user'

const DAY = 24 * 60 * 60 * 1000

function dateKey(daysFromNow: number, now: Date): string {
  const t = new Date(now.getTime() + daysFromNow * DAY)
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}

function iso(hoursAgo: number, now: Date): string {
  return new Date(now.getTime() - hoursAgo * 60 * 60 * 1000).toISOString()
}

export const DEMO_PROFILE: Profile = {
  id: 'demo-user',
  display_name: 'Demo Viewer',
  email: null,
  role: 'coo',
  year: null,
  major: null,
  skills: null,
  avatar_url: null,
  active: true,
  approved: true,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

const SUBSYSTEMS = [
  { id: 'chassis', name: 'Chassis' },
  { id: 'suspension', name: 'Suspension' },
  { id: 'powertrain', name: 'Powertrain' },
  { id: 'brakes', name: 'Brakes' },
  { id: 'electrical', name: 'Electrical' },
  { id: 'ergonomics', name: 'Ergonomics' },
]
const subsystemName = (id: string) => SUBSYSTEMS.find((s) => s.id === id)!

function task(id: string, title: string, subsystem: string, deadline: string | null, priority: TaskPriority, status: TaskStatus): Task {
  return {
    id,
    title,
    description: null,
    subsystem_id: subsystem,
    category_id: null,
    primary_owner_id: null,
    priority,
    status,
    deadline,
    created_by: 'demo',
    completed_at: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    legacy_id: null,
    legacy_assignee_raw: null,
    subsystem: subsystemName(subsystem),
  }
}

export function getDemoDashboard(now: Date = new Date()) {
  const d = (n: number) => dateKey(n, now)

  const overdueTasks = [
    task('t1', 'Finalize rear trailing arm gusset drawings', 'suspension', d(-3), 'High', 'In Progress'),
    task('t2', 'Order 4130 tube for front roll hoop', 'chassis', d(-1), 'Critical', 'To Do'),
  ]
  const dueSoonTasks = [
    task('t3', 'CVT tuning run: secondary spring swap', 'powertrain', d(2), 'High', 'In Progress'),
    task('t4', 'Kill switch wiring harness continuity test', 'electrical', d(4), 'Medium', 'To Do'),
    task('t5', 'Pedal box FEA (brake pedal at 2000 N)', 'brakes', d(6), 'High', 'Review'),
  ]
  const blockedTasks = [task('t6', 'Seat mount weld, waiting on fixture plate', 'ergonomics', d(9), 'Medium', 'Blocked')]
  const reviewTasks = [task('t7', 'Front knuckle v3 CAD review', 'suspension', d(5), 'High', 'Review')]

  const lead = (id: string, name: string) => ({ id, name, avatarUrl: null })
  const subsystems: SubsystemProgress[] = [
    { id: 'chassis', name: 'Chassis', total: 42, complete: 31, open: 11, overdue: 1, noDeadline: 2, blocked: 0, unassigned: 1, overdueUnassigned: 0, leads: [lead('l1', 'Jordan Reyes')] },
    { id: 'suspension', name: 'Suspension', total: 38, complete: 24, open: 14, overdue: 1, noDeadline: 3, blocked: 0, unassigned: 2, overdueUnassigned: 0, leads: [lead('l2', 'Sam Patel')] },
    { id: 'powertrain', name: 'Powertrain', total: 29, complete: 17, open: 12, overdue: 0, noDeadline: 1, blocked: 0, unassigned: 0, overdueUnassigned: 0, leads: [lead('l3', 'Riley Chen'), lead('l4', 'Avery Brooks')] },
    { id: 'brakes', name: 'Brakes', total: 18, complete: 13, open: 5, overdue: 0, noDeadline: 0, blocked: 0, unassigned: 1, overdueUnassigned: 0, leads: [lead('l5', 'Casey Morgan')] },
    { id: 'electrical', name: 'Electrical', total: 15, complete: 8, open: 7, overdue: 0, noDeadline: 2, blocked: 0, unassigned: 1, overdueUnassigned: 0, leads: [lead('l6', 'Taylor Nguyen')] },
    { id: 'ergonomics', name: 'Ergonomics', total: 12, complete: 7, open: 5, overdue: 0, noDeadline: 1, blocked: 1, unassigned: 0, overdueUnassigned: 0, leads: [lead('l7', 'Drew Kim')] },
  ]

  const counts = {
    overdue: overdueTasks.length,
    overdueSubsystems: 2,
    dueSoon: dueSoonTasks.length,
    blocked: blockedTasks.length,
    noDeadline: subsystems.reduce((n, s) => n + s.noDeadline, 0),
  }

  const upcoming: UpcomingItem[] = [
    { key: 'u1', kind: 'overdue', title: 'Order 4130 tube for front roll hoop', detail: 'Chassis · 1 day late', href: '/demo', sortKey: d(-1) },
    { key: 'u2', kind: 'task', title: 'CVT tuning run: secondary spring swap', detail: `Powertrain · in 2 days`, href: '/demo', sortKey: d(2) },
    { key: 'u3', kind: 'event', title: 'Shop night: frame jig setup', detail: 'In 3 days, 6:00 PM', href: '/demo', sortKey: d(3) },
    { key: 'u4', kind: 'milestone', title: 'Design freeze', detail: 'In 8 days', href: '/demo', sortKey: d(8) },
    { key: 'u5', kind: 'event', title: 'Sponsor visit: machine shop tour', detail: 'In 11 days', href: '/demo', sortKey: d(11) },
  ]

  const competition: CompetitionSettings = {
    season: '2027',
    competition_name: 'Baja SAE 2027 (sample)',
    competition_date: d(118),
    build_start: d(-40),
    design_freeze: d(8),
    manufacturing_start: d(22),
    testing_start: d(75),
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  }

  const mySubsystems: SubsystemMember[] = [
    { subsystem_id: 'chassis', user_id: 'demo-user', is_lead: true, created_at: '2026-01-01T00:00:00Z', subsystem: { id: 'chassis', name: 'Chassis', active: true } },
    { subsystem_id: 'suspension', user_id: 'demo-user', is_lead: false, created_at: '2026-01-01T00:00:00Z', subsystem: { id: 'suspension', name: 'Suspension', active: true } },
  ]

  const note = (id: string, title: string, hoursAgo: number, read: boolean): AppNotification => ({
    id,
    user_id: 'demo-user',
    type: 'task_assignment',
    title,
    message: null,
    entity_type: null,
    entity_id: null,
    read_at: read ? iso(hoursAgo - 1, now) : null,
    created_at: iso(hoursAgo, now),
  })
  const notifications = [
    note('n1', 'Front knuckle v3 is ready for CAD review', 2, false),
    note('n2', 'Purchase request approved: 4130 tube', 7, false),
    note('n3', 'You were assigned "Kill switch harness test"', 26, true),
    note('n4', 'Design freeze is in 8 days', 30, true),
  ]

  return { overdueTasks, dueSoonTasks, blockedTasks, reviewTasks, subsystems, counts, upcoming, competition, mySubsystems, notifications }
}
