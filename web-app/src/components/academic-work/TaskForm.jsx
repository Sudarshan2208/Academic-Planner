import { useEffect, useState } from 'react'
import { Icon } from '../ui/Icon'
import { DatePicker } from '../ui/DatePicker'
import { toISODate } from '../../utils/taskAdapter'

const initialForm = {
  title: '',
  subject: '',
  type: 'Assignment',
  deadline: '',
  importance: 'Medium',
  estimatedHours: '2',
  status: 'Pending',
  notes: '',
}

function TaskForm({
  open = false,
  onAddTask,
  initialTask = null,
  onSaveTask,
  onClose,
}) {
  const isEditing = Boolean(initialTask)
  const [form, setForm] = useState(() => ({
    ...initialForm,
    ...(initialTask || {}),
    estimatedHours: initialTask?.estimatedHours ?? '2',
    notes: initialTask?.notes ?? '',
  }))

  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const todayISO = toISODate(new Date())
    if (!form.title.trim() || !form.subject.trim()) {
      setError('Please enter a task name and subject.')
      return
    }
    if (!form.deadline) {
      setError('Please choose a deadline date from the calendar.')
      return
    }
    if (form.deadline < todayISO && (!isEditing || form.deadline !== initialTask?.deadline)) {
      setError('Deadline cannot be set to a past date. Choose today or a future date.')
      return
    }

    const taskDetails = {
      ...form,
      title: form.title.trim(),
      subject: form.subject.trim(),
      estimatedHours: Math.max(0.5, Number(form.estimatedHours) || 1),
      notes: (form.notes || '').trim(),
    }

    if (isEditing) {
      onSaveTask?.({ ...taskDetails, id: initialTask.id })
    } else {
      onAddTask?.({ ...taskDetails, id: crypto.randomUUID() })
    }
    onClose?.()
  }

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <form className="drawer-panel" onSubmit={handleSubmit}>
        <div className="drawer-header">
          <div>
            <p className="eyebrow">{isEditing ? 'Update record' : 'New commitment'}</p>
            <h2 id="task-drawer-title">
              {isEditing ? 'Edit Academic Task' : 'Add Academic Task'}
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close form"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="drawer-body task-drawer-fields">
          {error && (
            <div className="auth-error-box" role="alert" style={{ marginBottom: 0 }}>
              <Icon name="alert" size={14} />
              <span>{error}</span>
            </div>
          )}
          <label className="field-label">
            Task Name
            <input
              name="title"
              className="field-input"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g., Implement Red-Black Tree Delete Fixup"
              required
              autoFocus
            />
          </label>

          <label className="field-label">
            Subject / Course Code
            <input
              name="subject"
              className="field-input"
              value={form.subject}
              onChange={handleChange}
              placeholder="e.g., CS-301 Data Structures"
              required
            />
          </label>

          <div className="task-form-two-col">
            <label className="field-label">
              Task Type
              <select
                name="type"
                className="field-select"
                value={form.type}
                onChange={handleChange}
              >
                <option value="Assignment">Assignment</option>
                <option value="Lab">Lab</option>
                <option value="Test">Test / Exam</option>
                <option value="Project">Project</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label className="field-label">
              Importance
              <select
                name="importance"
                className="field-select"
                value={form.importance}
                onChange={handleChange}
              >
                <option value="High">High priority</option>
                <option value="Medium">Medium priority</option>
                <option value="Low">Low priority</option>
              </select>
            </label>
          </div>

          <div className="task-form-two-col">
            <label className="field-label">
              Deadline Date
              <DatePicker
                name="deadline"
                value={form.deadline}
                onChange={(val) => {
                  setForm((prev) => ({ ...prev, deadline: val }))
                  setError('')
                }}
                placeholder="Choose deadline"
                required
              />
            </label>

            <label className="field-label">
              Estimated Effort (hours)
              <input
                name="estimatedHours"
                type="number"
                min="0.5"
                max="80"
                step="0.5"
                className="field-input font-mono"
                value={form.estimatedHours}
                onChange={handleChange}
                required
              />
            </label>
          </div>

          <label className="field-label">
            Current Status
            <select
              name="status"
              className="field-select"
              value={form.status}
              onChange={handleChange}
            >
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </label>

          <label className="field-label">
            Notes &amp; Scope (optional)
            <textarea
              name="notes"
              className="field-textarea"
              value={form.notes}
              onChange={handleChange}
              placeholder="Submission checklist, key references, rubric requirements…"
            />
          </label>
        </div>

        <div className="drawer-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            <Icon name="check" size={15} />
            {isEditing ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default TaskForm
