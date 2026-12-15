function formatDueDate(dateValue) {
  if (!dateValue) return 'No deadline'

  const date = new Date(`${dateValue}T12:00:00`)
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  }).format(date)
}

function formatDueTime(timeValue) {
  if (!timeValue) return ''

  const [hours, minutes] = timeValue.split(':').map(Number)
  const date = new Date()
  date.setHours(hours, minutes, 0, 0)

  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit'
  }).format(date)
}

function getDeadlineLabel(task) {
  if (task.status === 'completed') return 'Completed'

  const today = new Date()
  const todayKey = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
  ].join('-')

  const deadline = new Date(`${task.dueDate}T${task.dueTime || '23:59'}:00`)
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowKey = [
    tomorrow.getFullYear(),
    String(tomorrow.getMonth() + 1).padStart(2, '0'),
    String(tomorrow.getDate()).padStart(2, '0')
  ].join('-')

  if (deadline.getTime() < Date.now()) return 'Overdue'
  if (task.dueDate === todayKey) return 'Due today'
  if (task.dueDate === tomorrowKey) return 'Due tomorrow'
  return formatDueDate(task.dueDate)
}

export default function AcademicTaskRow({
  task,
  onToggleComplete,
  onDelete
}) {
  const deadlineLabel = getDeadlineLabel(task)
  const isUrgent =
    task.status !== 'completed' &&
    (deadlineLabel === 'Overdue' ||
      deadlineLabel === 'Due today' ||
      deadlineLabel === 'Due tomorrow')

  return (
    <article
      className={`academic-task-row ${
        task.status === 'completed' ? 'is-complete' : ''
      }`}
    >
      <div className="academic-task-title-wrap">
        <button
          className={`academic-task-check ${
            task.status === 'completed' ? 'is-complete' : ''
          }`}
          type="button"
          aria-label={
            task.status === 'completed'
              ? `Mark ${task.title} as not completed`
              : `Mark ${task.title} as completed`
          }
          aria-pressed={task.status === 'completed'}
          onClick={() => onToggleComplete(task.id)}
        >
          {task.status === 'completed' ? '✓' : ''}
        </button>

        <div>
          <div className="academic-task-title">{task.title}</div>
          <div className="academic-task-type">
            {task.type}
            {task.status === 'in-progress' ? ' · In progress' : ''}
          </div>
        </div>
      </div>

      <div className="academic-task-subject">{task.subject}</div>

      <div
        className={`academic-task-due ${isUrgent ? 'is-urgent' : ''}`}
        title={`Due ${formatDueDate(task.dueDate)} at ${formatDueTime(task.dueTime)}`}
      >
        <div>{deadlineLabel}</div>
        <div>{formatDueTime(task.dueTime)}</div>
      </div>

      <div className="academic-task-effort">
        {task.estimatedHours} {task.estimatedHours === 1 ? 'hour' : 'hours'}
      </div>

      <div className="academic-task-actions">
        <span className={`academic-task-priority ${task.importance}`}>
          {task.importance}
        </span>
        <button
          className="academic-task-delete"
          type="button"
          aria-label={`Remove ${task.title}`}
          onClick={() => onDelete(task.id)}
        >
          Remove
        </button>
      </div>
    </article>
  )
}