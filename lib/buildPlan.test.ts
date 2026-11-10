import { describe, expect, it } from 'vitest'
import {
  OFF_CAMPUS_END,
  OFF_CAMPUS_START,
  PHASE_ORDER,
  PLAN_END,
  PLAN_START,
  addDays,
  barPlacement,
  countByStatus,
  dayOffset,
  daysUntil,
  formatDay,
  formatRange,
  groupByPhase,
  isLate,
  isOffCampus,
  isWeekend,
  parseDay,
  planDays,
  todayColumn,
  todayInEastern,
  weekHeaders,
  weekdayInitial,
  type PlanTask,
} from './buildPlan'
import { PLAN_TASKS } from './buildPlanData'

const days = planDays()

describe('dates', () => {
  it('lists every day from Nov 5 to Dec 4, 2026 (30 days)', () => {
    expect(days).toHaveLength(30)
    expect(days[0]).toBe('2026-11-05')
    expect(days[days.length - 1]).toBe('2026-12-04')
  })
  it('adds days across a month end', () => {
    expect(addDays('2026-11-29', 2)).toBe('2026-12-01')
    expect(addDays('2026-11-05', -1)).toBe('2026-11-04')
  })
  it('counts whole days between dates, both ways', () => {
    expect(dayOffset('2026-11-05', '2026-12-04')).toBe(29)
    expect(dayOffset('2026-12-04', '2026-11-05')).toBe(-29)
    expect(dayOffset('2026-11-05', '2026-11-05')).toBe(0)
  })
  it('refuses something that is not a calendar date', () => {
    expect(() => parseDay('Nov 5')).toThrow()
  })
  it('knows weekends and the Thanksgiving week off campus', () => {
    expect(isWeekend('2026-11-07')).toBe(true) // Saturday
    expect(isWeekend('2026-11-08')).toBe(true) // Sunday
    expect(isWeekend('2026-11-09')).toBe(false) // Monday
    expect([OFF_CAMPUS_START, OFF_CAMPUS_END].map(isOffCampus)).toEqual([true, true])
    expect(isOffCampus('2026-11-22')).toBe(false)
    expect(isOffCampus('2026-11-28')).toBe(false)
    expect(days.filter(isOffCampus)).toHaveLength(5)
  })
  it('writes dates the way people read them, never a day early', () => {
    expect(formatDay('2026-11-05')).toBe('Nov 5')
    expect(formatDay('2026-12-01')).toBe('Dec 1')
    expect(formatRange('2026-11-05', '2026-11-10')).toBe('Nov 5 to Nov 10')
    expect(formatRange('2026-11-30', '2026-11-30')).toBe('Nov 30')
    expect(['2026-11-05', '2026-11-09', '2026-11-08'].map(weekdayInitial)).toEqual(['T', 'M', 'S'])
  })
})

describe('barPlacement', () => {
  it('puts a bar on the right columns', () => {
    expect(barPlacement({ start: '2026-11-05', due: '2026-11-10' }, days)).toEqual({ col: 1, span: 6 })
    expect(barPlacement({ start: '2026-11-30', due: '2026-11-30' }, days)).toEqual({ col: 26, span: 1 })
    expect(barPlacement({ start: '2026-12-04', due: '2026-12-04' }, days)).toEqual({ col: 30, span: 1 })
  })
  it('clamps a bar that runs outside the days shown', () => {
    expect(barPlacement({ start: '2026-11-01', due: '2026-11-06' }, days)).toEqual({ col: 1, span: 2 })
    expect(barPlacement({ start: '2026-12-03', due: '2026-12-20' }, days)).toEqual({ col: 29, span: 2 })
  })
  it('has no bar for a task wholly outside the days, or one that ends before it starts', () => {
    expect(barPlacement({ start: '2026-10-01', due: '2026-10-05' }, days)).toBeNull()
    expect(barPlacement({ start: '2027-01-01', due: '2027-01-05' }, days)).toBeNull()
    expect(barPlacement({ start: '2026-11-10', due: '2026-11-09' }, days)).toBeNull()
    expect(barPlacement({ start: '2026-11-10', due: '2026-11-11' }, [])).toBeNull()
  })
})

describe('todayColumn / isLate / daysUntil', () => {
  it('finds today inside the chart and says nothing outside it', () => {
    expect(todayColumn('2026-11-10', days)).toBe(6)
    expect(todayColumn('2026-11-04', days)).toBeNull()
    expect(todayColumn('2026-12-05', days)).toBeNull()
  })
  it('calls a task late only when it is past due and not complete', () => {
    expect(isLate({ due: '2026-11-09', status: 'To Do' }, '2026-11-10')).toBe(true)
    expect(isLate({ due: '2026-11-10', status: 'To Do' }, '2026-11-10')).toBe(false)
    expect(isLate({ due: '2026-11-09', status: 'Complete' }, '2026-11-10')).toBe(false)
  })
  it('counts days until a date', () => {
    expect(daysUntil('2026-11-10', '2026-12-04')).toBe(24)
    expect(daysUntil('2026-11-10', '2026-11-09')).toBe(-1)
  })
})

describe('todayInEastern', () => {
  it('uses the team\'s own calendar day, not the server\'s UTC day', () => {
    // 9 pm Eastern on Nov 10 is already Nov 11 in UTC
    expect(todayInEastern(new Date('2026-11-11T02:00:00Z'))).toBe('2026-11-10')
    expect(todayInEastern(new Date('2026-11-10T14:00:00Z'))).toBe('2026-11-10')
  })
  it('handles the switch from daylight time (a date in July)', () => {
    expect(todayInEastern(new Date('2026-07-04T03:30:00Z'))).toBe('2026-07-03')
  })
  it('gives a date the chart can use', () => {
    expect(todayInEastern()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe('weekHeaders', () => {
  it('splits the 30 days into weeks that start on Mondays, the first one short', () => {
    const w = weekHeaders(days)
    expect(w.map((x) => x.label)).toEqual(['Nov 5', 'Nov 9', 'Nov 16', 'Nov 23', 'Nov 30'])
    expect(w.map((x) => x.span)).toEqual([4, 7, 7, 7, 5])
    expect(w.reduce((n, x) => n + x.span, 0)).toBe(30)
    expect(w[1].col).toBe(5)
  })
})

const t = (over: Partial<PlanTask>): PlanTask => ({
  id: 'x', number: null, phase: 'Front suspension', title: 'T', owner: null, start: '2026-11-05', due: '2026-11-06', priority: null, status: 'To Do', statusKnown: true, description: null, workstream: null, milestone: false, ...over,
})

describe('groupByPhase', () => {
  it('orders groups by phase and tasks by start date, and spans each group', () => {
    const g = groupByPhase([
      t({ id: 'a', phase: 'Assembly & test', start: '2026-11-30', due: '2026-11-30' }),
      t({ id: 'b', phase: 'Front suspension', start: '2026-11-10', due: '2026-11-12' }),
      t({ id: 'c', phase: 'Front suspension', start: '2026-11-05', due: '2026-11-10' }),
    ])
    expect(g.map((x) => x.phase)).toEqual(['Front suspension', 'Assembly & test'])
    expect(g[0].tasks.map((x) => x.id)).toEqual(['c', 'b'])
    expect(g[0]).toMatchObject({ start: '2026-11-05', due: '2026-11-12' })
  })
  it('leaves out empty phases', () => {
    expect(groupByPhase([])).toEqual([])
  })
})

describe('countByStatus', () => {
  it('counts each status', () => {
    expect(countByStatus([t({ status: 'To Do' }), t({ status: 'To Do' }), t({ status: 'Complete' })])).toEqual({ 'Not Started': 0, 'To Do': 2, 'In Progress': 0, Complete: 1 })
  })
})

describe('the build plan data itself', () => {
  it('has the 26 tasks from the spreadsheet', () => {
    expect(PLAN_TASKS).toHaveLength(26)
  })
  it('has unique ids and titles', () => {
    expect(new Set(PLAN_TASKS.map((x) => x.id)).size).toBe(PLAN_TASKS.length)
    expect(new Set(PLAN_TASKS.map((x) => x.title.toLowerCase())).size).toBe(PLAN_TASKS.length)
  })
  it('keeps every task inside the chart window with a due date on or after its start', () => {
    for (const x of PLAN_TASKS) {
      expect(x.start >= PLAN_START && x.due <= PLAN_END, `${x.title} is outside ${PLAN_START} to ${PLAN_END}`).toBe(true)
      expect(x.due >= x.start, `${x.title} ends before it starts`).toBe(true)
      expect(barPlacement(x, days), `${x.title} has no bar`).not.toBeNull()
    }
  })
  it('uses only known phases and statuses', () => {
    for (const x of PLAN_TASKS) {
      expect(PHASE_ORDER).toContain(x.phase)
      expect(['Not Started', 'To Do', 'In Progress', 'Complete']).toContain(x.status)
    }
  })
  it('has exactly one milestone: four wheels on Dec 4', () => {
    const m = PLAN_TASKS.filter((x) => x.milestone)
    expect(m).toHaveLength(1)
    expect(m[0].due).toBe(PLAN_END)
  })
  it('shows no task working through Thanksgiving week', () => {
    for (const x of PLAN_TASKS) {
      expect(!(x.start <= OFF_CAMPUS_END && x.due >= OFF_CAMPUS_START), `${x.title} runs through the off-campus week`).toBe(true)
    }
  })
})
