/**
 * Canonical task & assignment adapter.
 * Bridges local Academic Work tasks, Study Planner sessions,
 * Workload Insights, and Supabase-shaped published assignments.
 */

export function toISODate(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDaysISO(baseISO, offsetDays) {
  const d = new Date(`${baseISO}T00:00:00`)
  d.setDate(d.getDate() + offsetDays)
  return toISODate(d)
}

export function parseLocalDate(dateStr) {
  if (!dateStr) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date(`${dateStr}T23:59:00`)
  }
  const d = new Date(dateStr)
  return Number.isNaN(d.getTime()) ? null : d
}

export function getDaysUntil(deadlineStr, nowRef = null) {
  const now = nowRef ? new Date(nowRef) : new Date()
  now.setHours(0, 0, 0, 0)
  const target = parseLocalDate(deadlineStr)
  if (!target) return null
  target.setHours(0, 0, 0, 0)
  return Math.round((target - now) / 86400000)
}

export function formatDeadlineLabel(deadlineStr, nowRef = null) {
  const days = getDaysUntil(deadlineStr, nowRef)
  if (days === null) return 'No deadline'
  if (days < 0) return `${Math.abs(days)}d overdue`
  if (days === 0) return 'Due today'
  if (days === 1) return 'Due tomorrow'
  if (days <= 14) return `Due in ${days}d`
  const d = parseLocalDate(deadlineStr)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function getDeadlineTone(deadlineStr, completed = false, nowRef = null) {
  if (completed) return 'success'
  const days = getDaysUntil(deadlineStr, nowRef)
  if (days === null) return 'neutral'
  if (days < 0) return 'danger'
  if (days <= 2) return 'warning'
  if (days <= 6) return 'info'
  return 'neutral'
}

export function formatHours(hours) {
  const n = Number(hours) || 0
  if (Number.isInteger(n)) return `${n}h`
  return `${Math.round(n * 10) / 10}h`
}

export function formatMinutesAsDuration(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0))
  const h = Math.floor(m / 60)
  const rem = m % 60
  if (h === 0) return `${rem}m`
  if (rem === 0) return `${h}h`
  return `${h}h ${rem}m`
}

export function getSubjectCode(subjectName = '') {
  const trimmed = String(subjectName).trim()
  if (!trimmed) return 'GEN'
  const codeMatch = trimmed.match(/^[A-Z]{2,5}[-\s]?\d{2,4}/i)
  if (codeMatch) return codeMatch[0].toUpperCase().replace(/\s+/, '-')
  const words = trimmed.split(/\s+/).filter(Boolean)
  if (words.length >= 2) {
    return words
      .slice(0, 3)
      .map((w) => w[0])
      .join('')
      .toUpperCase()
  }
  return trimmed.slice(0, 4).toUpperCase()
}

/**
 * Normalizes a local task (Academic Work) into canonical shape.
 */
export function normalizeLocalTask(task) {
  const estimatedHours = Number(task.estimatedHours) || 1
  const importance = task.importance || 'Medium'
  const deadline = task.deadline || ''
  const completed = task.status === 'Completed'
  return {
    id: task.id,
    title: task.title,
    subject: task.subject || 'General',
    subjectCode: task.subjectCode || getSubjectCode(task.subject),
    type: task.type || 'Assignment',
    deadline,
    due_at: deadline ? `${deadline}T23:59:00` : '',
    dueDate: deadline,
    importance,
    priority: importance.toLowerCase(),
    estimatedHours,
    effortMinutes: Math.round(estimatedHours * 60),
    status: task.status || 'Pending',
    completed,
    notes: task.notes || '',
    source: 'local',
  }
}

/**
 * Normalizes a Supabase-shaped published assignment into canonical shape.
 */
export function normalizePortalAssignment(assignment, submission = null) {
  const subjectName = assignment.subjects?.name || assignment.subjectName || 'Course'
  const subjectCode = assignment.subjects?.code || getSubjectCode(subjectName)
  const effortMinutes = Number(assignment.estimated_effort_minutes) || 120
  const dueAt = assignment.due_at || ''
  const deadline = dueAt ? dueAt.slice(0, 10) : ''
  const isDone =
    submission?.status === 'submitted' ||
    submission?.status === 'resubmitted' ||
    submission?.status === 'graded'
  const days = getDaysUntil(deadline)
  const importance =
    days !== null && days <= 3 ? 'High' : effortMinutes >= 180 ? 'High' : effortMinutes >= 90 ? 'Medium' : 'Low'

  return {
    id: assignment.id,
    title: assignment.title,
    subject: subjectName,
    subjectCode,
    type: assignment.type || 'Assignment',
    deadline,
    due_at: dueAt,
    dueDate: deadline,
    importance,
    priority: importance.toLowerCase(),
    estimatedHours: Math.round((effortMinutes / 60) * 10) / 10,
    effortMinutes,
    status: isDone ? 'Completed' : 'Pending',
    completed: isDone,
    instructions: assignment.instructions || assignment.description || '',
    maxScore: assignment.max_score || 100,
    submissionStatus: submission?.status || 'not_submitted',
    source: 'portal',
  }
}

export function getLinkedMinutesForTask(taskId, sessions = [], completedOnly = false) {
  return sessions.reduce((sum, session) => {
    if (session.linkedTaskId !== taskId) return sum
    if (completedOnly && !session.completed) return sum
    return sum + (Number(session.durationMinutes) || 0)
  }, 0)
}
