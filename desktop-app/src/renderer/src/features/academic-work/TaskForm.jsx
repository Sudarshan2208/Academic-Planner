import { useState } from 'react'
import './TaskForm.css'

const initialForm = {
  title: '',
  subject: '',
  type: 'Assignment',
  dueDate: '',
  dueTime: '',
  estimatedHours: '1',
  importance: 'medium',
  reminder: 'day-before',
  notes: ''
}

export default function TaskForm({ onSave, onCancel }) {
  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState('')

  function handleChange(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
    setError('')
  }

  function handleSubmit(event) {
    event.preventDefault()

    const hours = Number(form.estimatedHours)

    if (!Number.isFinite(hours) || hours <= 0) {
      setError('Enter an estimated time greater than zero.')
      return
    }

    onSave({
      ...form,
      title: form.title.trim(),
      subject: form.subject.trim(),
      notes: form.notes.trim(),
      estimatedHours: hours
    })
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      onCancel()
    }
  }

  return (
    <div
      className="academic-task-backdrop"
      onMouseDown={handleBackdropClick}
    >
      <section
        className="academic-task-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="academic-task-dialog-title"
      >
        <div className="academic-task-dialog-heading">
          <div>
            <div className="academic-task-dialog-kicker">
              ACADEMIC WORK
            </div>
            <h2
              className="academic-task-dialog-title"
              id="academic-task-dialog-title"
            >
              Add a deadline
            </h2>
            <p className="academic-task-dialog-description">
              Record the submission date, importance, and time you expect the
              work to take.
            </p>
          </div>

          <button
            className="academic-task-close"
            type="button"
            aria-label="Close form"
            onClick={onCancel}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="academic-task-form-grid">
            <label className="academic-task-field full-width">
              Task or assessment title
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Example: Database lab report"
                maxLength={100}
                required
                autoFocus
              />
            </label>

            <label className="academic-task-field">
              Subject
              <input
                name="subject"
                value={form.subject}
                onChange={handleChange}
                placeholder="Example: Database Systems"
                maxLength={60}
                required
              />
            </label>

            <label className="academic-task-field">
              Work type
              <select
                name="type"
                value={form.type}
                onChange={handleChange}
              >
                <option>Assignment</option>
                <option>Lab work</option>
                <option>Internal test</option>
                <option>Exam preparation</option>
                <option>Project</option>
                <option>Other</option>
              </select>
            </label>

            <label className="academic-task-field">
              Due date
              <input
                name="dueDate"
                type="date"
                value={form.dueDate}
                onChange={handleChange}
                required
              />
            </label>

            <label className="academic-task-field">
              Submission time
              <input
                name="dueTime"
                type="time"
                value={form.dueTime}
                onChange={handleChange}
                required
              />
            </label>

            <label className="academic-task-field">
              Estimated time required
              <input
                name="estimatedHours"
                type="number"
                min="0.25"
                step="0.25"
                value={form.estimatedHours}
                onChange={handleChange}
                required
              />
            </label>

            <label className="academic-task-field">
              Importance
              <select
                name="importance"
                value={form.importance}
                onChange={handleChange}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>

            <label className="academic-task-field">
              Reminder
              <select
                name="reminder"
                value={form.reminder}
                onChange={handleChange}
              >
                <option value="day-before">1 day before</option>
                <option value="hour-before">1 hour before</option>
                <option value="none">No reminder</option>
              </select>
            </label>

            <label className="academic-task-field full-width">
              Notes <span>(optional)</span>
              <textarea
                name="notes"
                value={form.notes}
                onChange={handleChange}
                placeholder="Instructions or details to remember"
                maxLength={500}
              />
            </label>
          </div>

          {error && (
            <p className="academic-task-form-error" role="alert">
              {error}
            </p>
          )}

          <div className="academic-task-form-actions">
            <button
              className="academic-task-cancel"
              type="button"
              onClick={onCancel}
            >
              Cancel
            </button>
            <button className="academic-task-save" type="submit">
              Save academic work
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}