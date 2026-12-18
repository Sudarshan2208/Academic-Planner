import { useState } from 'react'

const initialForm = {
  title: '',
  subject: '',
  type: 'Assignment',
  deadline: '',
  importance: 'Medium',
  estimatedHours: '',
  status: 'Pending'
}

function TaskForm({
  onAddTask,
  initialTask = null,
  onSaveTask,
  onCancel
}) {
  const isEditing = Boolean(initialTask)

  const [form, setForm] = useState(() => ({
    ...initialForm,
    ...(initialTask || '')
  }))

  function handleChange(event) {
    const { name, value } = event.target

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value
    }))
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (!form.title.trim() || !form.subject.trim()) {
      return
    }

    const taskDetails = {
      ...form,
      title: form.title.trim(),
      subject: form.subject.trim(),
      estimatedHours: Number(form.estimatedHours)
    }

    if (isEditing) {
      onSaveTask({
        ...taskDetails,
        id: initialTask.id
      })

      return
    }

    onAddTask({
      ...taskDetails,
      id: crypto.randomUUID()
    })

    setForm(initialForm)
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <h2>
        {isEditing ? 'Edit Academic Task' : 'Add Academic Task'}
      </h2>

      <div className="task-form-grid">
        <label>
          Task Name
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="Enter task name"
            required
          />
        </label>

        <label>
          Subject
          <input
            name="subject"
            value={form.subject}
            onChange={handleChange}
            placeholder="Enter subject name"
            required
          />
        </label>

        <label>
          Task Type
          <select
            name="type"
            value={form.type}
            onChange={handleChange}
          >
            <option>Assignment</option>
            <option>Lab</option>
            <option>Test</option>
            <option>Project</option>
            <option>Other</option>
          </select>
        </label>

        <label>
          Deadline
          <input
            type="date"
            name="deadline"
            value={form.deadline}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Importance
          <select
            name="importance"
            value={form.importance}
            onChange={handleChange}
          >
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
          </select>
        </label>

        <label>
          Estimated Hours
          <input
            type="number"
            name="estimatedHours"
            value={form.estimatedHours}
            onChange={handleChange}
            placeholder="Example: 2"
            min="0.25"
            step="0.25"
            required
          />
        </label>

        <label>
          Status
          <select
            name="status"
            value={form.status}
            onChange={handleChange}
          >
            <option>Pending</option>
            <option>In Progress</option>
            <option>Completed</option>
          </select>
        </label>
      </div>

      <div className="task-form-actions">
        <button type="submit" className="task-submit">
          {isEditing ? 'Save Changes' : 'Add Task'}
        </button>

        {isEditing && (
          <button
            type="button"
            className="task-cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

export default TaskForm