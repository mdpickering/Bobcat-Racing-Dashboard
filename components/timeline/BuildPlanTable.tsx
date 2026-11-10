import DataTable, { type Column } from '@/components/ui/DataTable'
import StatusBadge from '@/components/ui/StatusBadge'
import { formatRange, isLate, type PlanPriority, type PlanStatus, type PlanTask } from '@/lib/buildPlan'
import type { StatusTone } from '@/lib/status'
import { STATUS_LABEL } from './BuildPlanChart'

const STATUS_TONE: Record<PlanStatus, StatusTone> = { 'Not Started': 'neutral', 'To Do': 'info', 'In Progress': 'brand', Complete: 'success' }
const PRIORITY_TONE: Record<PlanPriority, StatusTone> = { Critical: 'danger', High: 'warning', Medium: 'info', Low: 'neutral' }

// Every task with its details, soonest due first: what it is, who has it, when, how important, where it stands.
export default function BuildPlanTable({ tasks, todayKey }: { tasks: PlanTask[]; todayKey: string }) {
  const rows = [...tasks].sort((a, b) => a.due.localeCompare(b.due) || a.start.localeCompare(b.start) || a.title.localeCompare(b.title))
  const columns: Column<PlanTask>[] = [
    {
      key: 'task',
      header: 'Task',
      cell: (t) => (
        <>
          <div className="font-medium text-text-primary">{t.title}</div>
          {t.description && <div className="mt-0.5 max-w-xl text-2xs leading-4 text-text-muted">{t.description}</div>}
          <div className="mt-1 text-2xs text-text-muted md:hidden">{[t.owner, formatRange(t.start, t.due)].filter(Boolean).join(' · ')}</div>
        </>
      ),
    },
    { key: 'owner', header: 'Owner', hideBelow: 'md', cell: (t) => <span className={t.owner === 'Unassigned' ? 'text-text-muted' : 'text-text-secondary'}>{t.owner ?? '—'}</span> },
    { key: 'dates', header: 'Dates', hideBelow: 'md', cell: (t) => <span className="whitespace-nowrap text-text-secondary">{formatRange(t.start, t.due)}</span> },
    { key: 'priority', header: 'Priority', hideBelow: 'sm', cell: (t) => (t.priority ? <StatusBadge tone={PRIORITY_TONE[t.priority]}>{t.priority}</StatusBadge> : <span className="text-text-muted">—</span>) },
    {
      key: 'status',
      header: 'Status',
      cell: (t) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge tone={STATUS_TONE[t.status]}>{STATUS_LABEL[t.status]}</StatusBadge>
          {!t.statusKnown && <span className="text-2xs text-text-muted">not set in the spreadsheet</span>}
          {isLate(t, todayKey) && <span className="text-2xs font-medium text-status-danger">Past its due date</span>}
        </div>
      ),
    },
  ]
  return <DataTable caption="Build plan tasks" countLabel="tasks" columns={columns} rows={rows} rowKey={(t) => t.id} density="comfortable" />
}
