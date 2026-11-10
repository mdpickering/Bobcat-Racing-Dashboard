import { barPlacement, formatDay, formatRange, groupByPhase, isOffCampus, isWeekend, planDays, todayColumn, weekdayInitial, weekHeaders, type PlanStatus, type PlanTask } from '@/lib/buildPlan'

// The build plan as a day-by-day chart: one row per task, a bar from its start to its due date, grouped by phase. Weekends are shaded
// lightly, the Thanksgiving week off campus darker, and a line marks today. A bar's colour is its status; the status is also written
// in the table below and in the bar's accessible label, so colour is never the only signal. Server-rendered: nothing here needs the browser.

const BAR: Record<PlanStatus, string> = {
  'Not Started': 'bg-accent-blue/40 ring-1 ring-inset ring-accent-blue/70',
  'To Do': 'bg-accent-blue',
  'In Progress': 'bg-accent',
  Complete: 'bg-status-success',
}

export const STATUS_LABEL: Record<PlanStatus, string> = { 'Not Started': 'Not started', 'To Do': 'To do', 'In Progress': 'In progress', Complete: 'Complete' }

function Legend() {
  const item = (swatch: React.ReactNode, label: string) => (
    <li className="flex items-center gap-1.5">
      {swatch}
      <span>{label}</span>
    </li>
  )
  return (
    <ul className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-2xs text-text-secondary" aria-label="Chart key">
      {item(<span className={`h-2.5 w-5 rounded-sm ${BAR['Not Started']}`} aria-hidden="true" />, 'Not started')}
      {item(<span className={`h-2.5 w-5 rounded-sm ${BAR['To Do']}`} aria-hidden="true" />, 'To do')}
      {item(<span className={`h-2.5 w-5 rounded-sm ${BAR['In Progress']}`} aria-hidden="true" />, 'In progress')}
      {item(<span className={`h-2.5 w-5 rounded-sm ${BAR.Complete}`} aria-hidden="true" />, 'Complete')}
      {item(<span className="h-2.5 w-2.5 rotate-45 bg-accent" aria-hidden="true" />, 'Milestone')}
      {item(<span className="h-3 w-0.5 bg-status-danger" aria-hidden="true" />, 'Today')}
      {item(<span className="h-2.5 w-5 rounded-sm bg-text-secondary/30" aria-hidden="true" />, 'Thanksgiving, off campus')}
      {item(<span className="h-2.5 w-5 rounded-sm bg-text-secondary/10 ring-1 ring-inset ring-border" aria-hidden="true" />, 'Weekend')}
    </ul>
  )
}

export default function BuildPlanChart({ tasks, todayKey }: { tasks: PlanTask[]; todayKey: string }) {
  const days = planDays()
  const weeks = weekHeaders(days)
  const groups = groupByPhase(tasks)
  const today = todayColumn(todayKey, days)
  const cols = { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }
  const dayShade = (d: string) => (isOffCampus(d) ? 'bg-text-secondary/20' : isWeekend(d) ? 'bg-text-secondary/10' : '')

  // the 30 background day cells, used behind every row so weekends and the off-campus week run as continuous bands
  const cells = days.map((d, i) => <div key={d} style={{ gridRow: 1, gridColumn: i + 1 }} className={`border-l border-border/40 ${dayShade(d)}`} aria-hidden="true" />)

  return (
    <div>
      <Legend />
      <div className="print-exact overflow-x-auto rounded-2xl border border-border bg-surface shadow-panel scrollbar-thin">
        <div className="relative min-w-[1100px] print:min-w-0">
          {/* header: weeks, then the days */}
          <div className="flex border-b border-border bg-surface-raised/60">
            <div className="sticky left-0 z-20 flex w-60 flex-shrink-0 items-end bg-surface-raised px-4 py-2 text-2xs font-semibold text-text-secondary print:static">Task</div>
            <div className="grid flex-1" style={cols}>
              {weeks.map((w) => {
                const off = isOffCampus(days[w.col - 1])
                return (
                  <div key={w.label} style={{ gridRow: 1, gridColumn: `${w.col} / span ${w.span}` }} className={`border-l border-border/60 px-2 py-1.5 text-2xs font-semibold ${off ? 'bg-text-secondary/20 text-text-primary' : 'text-text-secondary'}`}>
                    {formatDay(days[w.col - 1])}
                    {off && <span className="ml-1 font-normal"> · Thanksgiving, off campus</span>}
                  </div>
                )
              })}
              {days.map((d, i) => (
                <div key={d} style={{ gridRow: 2, gridColumn: i + 1 }} className={`border-l border-border/60 py-1 text-center text-2xs leading-4 ${dayShade(d)} ${d === todayKey ? 'font-bold text-status-danger' : 'text-text-muted'}`}>
                  <div className="font-mono tabular-nums">{Number(d.slice(8))}</div>
                  <div>{weekdayInitial(d)}</div>
                </div>
              ))}
            </div>
          </div>

          {groups.map((g) => (
            <div key={g.phase}>
              <div className="flex border-b border-border bg-surface-raised/40">
                <div className="sticky left-0 z-10 w-60 flex-shrink-0 bg-surface-raised px-4 py-1.5 text-2xs font-semibold uppercase tracking-wide text-text-secondary print:static">
                  {g.phase} <span className="ml-1 font-normal normal-case tracking-normal text-text-muted">({g.tasks.length})</span>
                </div>
                <div className="grid flex-1" style={cols}>{cells}</div>
              </div>
              {g.tasks.map((t) => {
                const place = barPlacement(t, days)
                const label = `${t.title}. ${formatRange(t.start, t.due)}. ${STATUS_LABEL[t.status]}${t.owner ? `. ${t.owner}` : ''}.`
                return (
                  <div key={t.id} className="flex border-b border-border/70 last:border-b-0">
                    <div className="sticky left-0 z-10 w-60 flex-shrink-0 bg-surface px-4 py-2 print:static">
                      <div className="flex items-start gap-1.5">
                        {t.priority === 'Critical' && <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-status-danger" title="Critical priority" aria-label="Critical priority" />}
                        <span className="line-clamp-3 text-xs font-medium leading-4 text-text-primary" title={t.title}>
                          {t.title}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-2xs text-text-muted">
                        {[t.owner, formatRange(t.start, t.due)].filter(Boolean).join(' · ')}
                        {!t.statusKnown && ' · status not set'}
                      </div>
                    </div>
                    <div className="grid flex-1 items-center" style={cols}>
                      {cells}
                      {place &&
                        (t.milestone ? (
                          <div style={{ gridRow: 1, gridColumn: `${place.col} / span ${place.span}` }} className="z-[1] flex justify-center" role="img" aria-label={label}>
                            <span className="h-4 w-4 rotate-45 bg-accent shadow-glow" />
                          </div>
                        ) : (
                          <div style={{ gridRow: 1, gridColumn: `${place.col} / span ${place.span}` }} className={`z-[1] mx-px h-5 rounded-md ${BAR[t.status]}`} role="img" aria-label={label} title={`${t.title}: ${formatRange(t.start, t.due)}`} />
                        ))}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}

          {/* today: a thin line down the days area */}
          {today && (
            <div className="pointer-events-none absolute inset-y-0 left-60 right-0" aria-hidden="true">
              <div className="absolute inset-y-0 w-px bg-status-danger" style={{ left: `${((today - 0.5) / days.length) * 100}%` }} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
