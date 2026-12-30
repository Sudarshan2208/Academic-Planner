import { useMemo, useState } from 'react'
import { Icon } from '../ui/Icon'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import TaskForm from './TaskForm'
import TaskList from './TaskList'
import { formatHours, getDaysUntil, normalizeLocalTask } from '../../utils/taskAdapter'
import './AcademicWork.css'

const importanceOrder = { High: 3, Medium: 2, Low: 1 }
const STATUS_CYCLE = {
  Pending: 'In Progress',
  'In Progress': 'Completed',
  Completed: 'Pending',
}

function AcademicWork({
  tasks = [],
  sessions = [],
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onOpenScheduler,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [viewMode, setViewMode] = useState('cards')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [sortBy, setSortBy] = useState('deadline')

  const stats = useMemo(() => {
    const pending = tasks.filter((t) => t.status !== 'Completed')
    const inProgress = tasks.filter((t) => t.status === 'In Progress')
    const completed = tasks.filter((t) => t.status === 'Completed')
    const overdue = pending.filter((t) => {
      const d = getDaysUntil(t.deadline)
      return d !== null && d < 0
    })
    const remainingHours = pending.reduce((sum, t) => sum + (Number(t.estimatedHours) || 0), 0)
    return {
      total: tasks.length,
      pending: pending.length,
      inProgress: inProgress.length,
      completed: completed.length,
      overdue: overdue.length,
      remainingHours,
    }
  }, [tasks])

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = tasks.filter((task) => {
      if (statusFilter !== 'All' && task.status !== statusFilter) return false
      if (typeFilter !== 'All' && task.type !== typeFilter) return false
      if (q) {
        const hay = `${task.title} ${task.subject} ${task.type} ${task.notes || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    return filtered.sort((a, b) => {
      if (sortBy === 'importance') {
        return (
          (importanceOrder[b.importance] || 0) - (importanceOrder[a.importance] || 0) ||
          (a.deadline || '').localeCompare(b.deadline || '')
        )
      }
      if (sortBy === 'hours') {
        return (Number(b.estimatedHours) || 0) - (Number(a.estimatedHours) || 0)
      }
      if (sortBy === 'subject') {
        return (a.subject || '').localeCompare(b.subject || '')
      }
      return (a.deadline || '9999-99-99').localeCompare(b.deadline || '9999-99-99')
    })
  }, [tasks, query, statusFilter, typeFilter, sortBy])

  function openNewTask() {
    setEditingTask(null)
    setDrawerOpen(true)
  }

  function handleEditTask(task) {
    setEditingTask(task)
    setDrawerOpen(true)
  }

  function handleCycleStatus(task) {
    const nextStatus = STATUS_CYCLE[task.status] || 'Pending'
    onUpdateTask?.({ ...task, status: nextStatus })
  }

  function handleScheduleTask(task) {
    onOpenScheduler?.(normalizeLocalTask(task))
  }

  return (
    <section className="academic-work">
      <header className="page-header is-work">
        <div className="page-header-copy">
          <p className="eyebrow">Personal ledger</p>
          <h1>Academic Work</h1>
          <p>
            Track assignments, labs, exams, and projects with effort estimates directly linked to the Study Planner and Intelligent Scheduler.
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onOpenScheduler?.(null)}
          >
            <Icon name="sparkles" size={15} />
            Auto-plan queue
          </button>
          <button type="button" className="btn btn-primary" onClick={openNewTask}>
            <Icon name="plus" size={15} />
            New task
          </button>
        </div>
      </header>

      <div className="aw-stats-strip">
        <div className="aw-stat">
          <span>Active</span>
          <strong className="font-mono">{stats.pending}</strong>
        </div>
        <div className="aw-stat">
          <span>In Progress</span>
          <strong className="font-mono">{stats.inProgress}</strong>
        </div>
        <div className="aw-stat">
          <span>Completed</span>
          <strong className="font-mono">{stats.completed}</strong>
        </div>
        <div className={`aw-stat ${stats.overdue > 0 ? 'is-alert' : ''}`}>
          <span>Overdue</span>
          <strong className="font-mono">{stats.overdue}</strong>
        </div>
        <div className="aw-stat">
          <span>Remaining Effort</span>
          <strong className="font-mono">{formatHours(stats.remainingHours)}</strong>
        </div>
      </div>

      <div className="aw-toolbar folio-card">
        <div className="aw-search">
          <Icon name="search" size={15} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by task, subject, or notes…"
            aria-label="Search academic tasks"
          />
        </div>

        <div className="aw-filters">
          <select
            className="field-select aw-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="All">All statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            className="field-select aw-select"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by type"
          >
            <option value="All">All types</option>
            <option value="Assignment">Assignment</option>
            <option value="Lab">Lab</option>
            <option value="Test">Test</option>
            <option value="Project">Project</option>
            <option value="Other">Other</option>
          </select>

          <select
            className="field-select aw-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort tasks"
          >
            <option value="deadline">Sort: Due Date</option>
            <option value="importance">Sort: Priority</option>
            <option value="hours">Sort: Effort (High)</option>
            <option value="subject">Sort: Subject</option>
          </select>

          <div className="aw-view-toggle" role="group" aria-label="Display layout">
            <button
              type="button"
              className={viewMode === 'cards' ? 'is-active' : ''}
              onClick={() => setViewMode('cards')}
              aria-label="Card grid view"
            >
              <Icon name="grid" size={15} />
            </button>
            <button
              type="button"
              className={viewMode === 'table' ? 'is-active' : ''}
              onClick={() => setViewMode('table')}
              aria-label="Ledger table view"
            >
              <Icon name="list" size={15} />
            </button>
          </div>
        </div>
      </div>

      <TaskList
        tasks={filteredTasks}
        sessions={sessions}
        viewMode={viewMode}
        onEditTask={handleEditTask}
        onDeleteTask={(task) => setPendingDelete(task)}
        onCycleStatus={handleCycleStatus}
        onScheduleTask={handleScheduleTask}
      />

      <TaskForm
        key={editingTask ? editingTask.id : drawerOpen ? 'new-open' : 'closed'}
        open={drawerOpen}
        initialTask={editingTask}
        onAddTask={onAddTask}
        onSaveTask={(updated) => {
          onUpdateTask?.(updated)
          setEditingTask(null)
        }}
        onClose={() => {
          setDrawerOpen(false)
          setEditingTask(null)
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete academic task?"
        message={
          pendingDelete
            ? `Remove "${pendingDelete.title}" permanently from your academic ledger? Any linked study sessions remain on your calendar.`
            : ''
        }
        confirmLabel="Delete task"
        tone="danger"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) onDeleteTask?.(pendingDelete.id)
          setPendingDelete(null)
        }}
      />
    </section>
  )
}

export default AcademicWork
