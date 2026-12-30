import { Icon } from '../ui/Icon'
import {
  formatDeadlineLabel,
  formatHours,
  formatMinutesAsDuration,
  getDeadlineTone,
  getLinkedMinutesForTask,
  getSubjectCode,
} from '../../utils/taskAdapter'

function statusBadgeTone(status) {
  if (status === 'Completed') return 'success'
  if (status === 'In Progress') return 'info'
  return 'neutral'
}

function importanceTone(imp) {
  if (imp === 'High') return 'danger'
  if (imp === 'Medium') return 'warning'
  return 'success'
}

function TaskList({
  tasks = [],
  sessions = [],
  viewMode = 'cards',
  onEditTask,
  onDeleteTask,
  onCycleStatus,
  onScheduleTask,
}) {
  if (tasks.length === 0) {
    return (
      <div className="task-empty-state folio-card">
        <Icon name="work" size={26} />
        <h3>No matching academic tasks</h3>
        <p>Adjust your search or filters, or create a new assignment, lab, test, or project.</p>
      </div>
    )
  }

  if (viewMode === 'table') {
    return (
      <div className="task-table-wrap folio-card">
        <table className="task-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Task &amp; Subject</th>
              <th>Type</th>
              <th>Deadline</th>
              <th>Priority</th>
              <th>Planned / Est.</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => {
              const isDone = task.status === 'Completed'
              const linkedMins = getLinkedMinutesForTask(task.id, sessions)
              const tone = getDeadlineTone(task.deadline, isDone)
              return (
                <tr key={task.id} className={isDone ? 'is-done' : ''}>
                  <td>
                    <button
                      type="button"
                      className={`status-pill is-${statusBadgeTone(task.status)}`}
                      onClick={() => onCycleStatus?.(task)}
                      title="Click to cycle status"
                    >
                      {task.status}
                    </button>
                  </td>
                  <td>
                    <div className="table-title-cell">
                      <strong>{task.title}</strong>
                      <span>
                        <code className="font-mono">{getSubjectCode(task.subject)}</code>{' '}
                        {task.subject}
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className="badge">{task.type}</span>
                  </td>
                  <td>
                    <span className={`badge badge-${tone === 'neutral' ? 'info' : tone}`}>
                      {formatDeadlineLabel(task.deadline)}
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-${importanceTone(task.importance)}`}>
                      {task.importance}
                    </span>
                  </td>
                  <td className="font-mono" style={{ fontSize: '12px' }}>
                    {formatMinutesAsDuration(linkedMins)} / {formatHours(task.estimatedHours)}
                  </td>
                  <td>
                    <div className="table-actions">
                      {!isDone && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onScheduleTask?.(task)}
                          title="Smart schedule study sessions"
                        >
                          <Icon name="sparkles" size={13} />
                          Plan
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => onEditTask?.(task)}
                        aria-label={`Edit ${task.title}`}
                      >
                        <Icon name="edit" size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => onDeleteTask?.(task)}
                        aria-label={`Delete ${task.title}`}
                      >
                        <Icon name="trash" size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="task-grid">
      {tasks.map((task) => {
        const isDone = task.status === 'Completed'
        const linkedMins = getLinkedMinutesForTask(task.id, sessions)
        const targetMins = Math.max(30, (Number(task.estimatedHours) || 1) * 60)
        const scheduledPct = Math.min(100, Math.round((linkedMins / targetMins) * 100))
        const tone = getDeadlineTone(task.deadline, isDone)

        return (
          <article
            className={`task-card folio-card ${isDone ? 'is-completed' : ''} is-imp-${task.importance.toLowerCase()}`}
            key={task.id}
          >
            <div className="task-card-top">
              <div className="task-card-tags">
                <span className="badge font-mono">{getSubjectCode(task.subject)}</span>
                <span className="badge">{task.type}</span>
              </div>
              <button
                type="button"
                className={`status-pill is-${statusBadgeTone(task.status)}`}
                onClick={() => onCycleStatus?.(task)}
                title="Click to cycle status"
              >
                {task.status}
              </button>
            </div>

            <h3 className="task-card-title">{task.title}</h3>
            <p className="task-card-subject">{task.subject}</p>
            {task.notes && <p className="task-card-notes">{task.notes}</p>}

            <div className="task-effort-block">
              <div className="task-effort-row">
                <span>Study planned</span>
                <strong className="font-mono">
                  {formatMinutesAsDuration(linkedMins)} / {formatHours(task.estimatedHours)}
                </strong>
              </div>
              <div className="task-effort-bar">
                <div style={{ width: `${scheduledPct}%` }} />
              </div>
            </div>

            <div className="task-meta-grid">
              <div>
                <span>Deadline</span>
                <strong className={`text-${tone}`}>
                  {formatDeadlineLabel(task.deadline)}
                </strong>
              </div>
              <div>
                <span>Due date</span>
                <strong className="font-mono">
                  {task.deadline
                    ? new Date(`${task.deadline}T00:00:00`).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })
                    : '—'}
                </strong>
              </div>
              <div>
                <span>Priority</span>
                <strong className={`text-${importanceTone(task.importance)}`}>
                  {task.importance}
                </strong>
              </div>
            </div>

            <div className="task-card-actions">
              {!isDone && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onScheduleTask?.(task)}
                >
                  <Icon name="sparkles" size={13} />
                  Smart plan
                </button>
              )}
              <div className="task-card-actions-right">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onEditTask?.(task)}
                >
                  <Icon name="edit" size={13} />
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm"
                  onClick={() => onDeleteTask?.(task)}
                  aria-label={`Delete ${task.title}`}
                >
                  <Icon name="trash" size={13} />
                </button>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export default TaskList
