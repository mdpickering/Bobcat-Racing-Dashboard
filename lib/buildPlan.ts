// The build plan: a day-by-day chart of the work between now and the "four wheels on the ground" milestone (the spreadsheet
// "Baja Fall Sem Revised"). The data is in lib/buildPlanData.ts. This file holds the types and the pure date and layout helpers
// the chart uses, so they can be unit tested. All dates are calendar dates written 'YYYY-MM-DD' and are handled as UTC, so no
// viewer's time zone can shift a bar by a day.

export type PlanStatus = 'Not Started' | 'To Do' | 'In Progress' | 'Complete'
export type PlanPriority = 'Critical' | 'High' | 'Medium' | 'Low'
export type PlanPhase = 'Verify & plan' | 'Front suspension' | 'Rear suspension' | 'Drivetrain & hardware' | 'Assembly & test' | 'Milestone'

export interface PlanTask {
  id: string
  // the ID in the spreadsheet's tracker, when it has one
  number: number | null
  phase: PlanPhase
  title: string
  owner: string | null
  start: string
  due: string
  priority: PlanPriority | null
  status: PlanStatus
  // false when the spreadsheet's link to the tracker was broken, so the status shown is a placeholder
  statusKnown: boolean
  description: string | null
  workstream: string | null
  milestone: boolean
}

export const PLAN_START = '2026-11-05'
export const PLAN_END = '2026-12-04'
// Thanksgiving week: the team is off campus
export const OFF_CAMPUS_START = '2026-11-23'
export const OFF_CAMPUS_END = '2026-11-27'

export const PHASE_ORDER: PlanPhase[] = ['Verify & plan', 'Front suspension', 'Rear suspension', 'Drivetrain & hardware', 'Assembly & test', 'Milestone']

const DAY_MS = 86_400_000
const KEY = /^(\d{4})-(\d{2})-(\d{2})$/

export function parseDay(key: string): number {
  const m = KEY.exec(key)
  if (!m) throw new Error(`Not a calendar date: ${key}`)
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

export function addDays(key: string, n: number): string {
  return new Date(parseDay(key) + n * DAY_MS).toISOString().slice(0, 10)
}

/** Whole days from a to b (negative if b is earlier). */
export const dayOffset = (a: string, b: string): number => Math.round((parseDay(b) - parseDay(a)) / DAY_MS)

/** Every day from start to end inclusive. */
export function planDays(start: string = PLAN_START, end: string = PLAN_END): string[] {
  const n = dayOffset(start, end)
  return Array.from({ length: n + 1 }, (_, i) => addDays(start, i))
}

export const isWeekend = (key: string): boolean => [0, 6].includes(new Date(parseDay(key)).getUTCDay())
export const isOffCampus = (key: string): boolean => key >= OFF_CAMPUS_START && key <= OFF_CAMPUS_END

/** "Nov 5" */
export const formatDay = (key: string): string => new Date(parseDay(key)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

/** "Nov 5 to Nov 10", or just "Nov 30" for a one-day task. */
export const formatRange = (start: string, due: string): string => (start === due ? formatDay(start) : `${formatDay(start)} to ${formatDay(due)}`)

/** Weekday letter for a column header: M T W T F S S. */
export const weekdayInitial = (key: string): string => 'SMTWTFS'[new Date(parseDay(key)).getUTCDay()]

/**
 * Where a task's bar sits: the 1-based first column and how many columns it spans, clamped to the days shown. Null if the task is
 * entirely outside them (or ends before it starts).
 */
export function barPlacement(task: Pick<PlanTask, 'start' | 'due'>, days: string[]): { col: number; span: number } | null {
  if (days.length === 0 || task.due < task.start) return null
  const first = days[0]
  const last = days[days.length - 1]
  if (task.due < first || task.start > last) return null
  const from = Math.max(0, dayOffset(first, task.start))
  const to = Math.min(days.length - 1, dayOffset(first, task.due))
  return { col: from + 1, span: to - from + 1 }
}

/** The 1-based column for today, or null when today is outside the days shown. */
export function todayColumn(todayKey: string, days: string[]): number | null {
  const i = days.indexOf(todayKey)
  return i < 0 ? null : i + 1
}

/** Weeks across the top of the chart: each week starts on a Monday, and the first and last may be short. */
export function weekHeaders(days: string[]): { label: string; col: number; span: number }[] {
  const weeks: { label: string; col: number; span: number }[] = []
  days.forEach((d, i) => {
    const monday = new Date(parseDay(d)).getUTCDay() === 1
    if (i === 0 || monday) weeks.push({ label: formatDay(d), col: i + 1, span: 1 })
    else weeks[weeks.length - 1].span += 1
  })
  return weeks
}

export interface PlanGroup {
  phase: PlanPhase
  tasks: PlanTask[]
  start: string
  due: string
}

/** Tasks grouped by phase in the planned order, each group sorted by start date then due date. Empty phases are left out. */
export function groupByPhase(tasks: PlanTask[]): PlanGroup[] {
  return PHASE_ORDER.map((phase) => {
    const mine = tasks.filter((t) => t.phase === phase).sort((a, b) => a.start.localeCompare(b.start) || a.due.localeCompare(b.due))
    return { phase, tasks: mine, start: mine.reduce((m, t) => (t.start < m ? t.start : m), mine[0]?.start ?? ''), due: mine.reduce((m, t) => (t.due > m ? t.due : m), mine[0]?.due ?? '') }
  }).filter((g) => g.tasks.length > 0)
}

export function countByStatus(tasks: PlanTask[]): Record<PlanStatus, number> {
  const out: Record<PlanStatus, number> = { 'Not Started': 0, 'To Do': 0, 'In Progress': 0, Complete: 0 }
  for (const t of tasks) out[t.status] += 1
  return out
}

/** Past its due date and not finished. */
export const isLate = (task: Pick<PlanTask, 'due' | 'status'>, todayKey: string): boolean => task.status !== 'Complete' && task.due < todayKey

/**
 * Today's calendar date for the team (Eastern time) as 'YYYY-MM-DD'. The server clock is UTC, which already says "tomorrow" from
 * about 7 or 8 in the evening in Connecticut, so the date is worked out in the team's own time zone.
 */
export function todayInEastern(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

/** Whole days from today until a date (0 = today, negative = past). */
export const daysUntil = (todayKey: string, key: string): number => dayOffset(todayKey, key)
