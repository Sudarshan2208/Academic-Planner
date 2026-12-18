import { useState } from 'react'
import TaskForm from './TaskForm'
import TaskList from './TaskList'
import './AcademicWork.css'

const importanceOrder = {
  High: 3,
  Medium: 2,
  Low: 1
}

function AcademicWork({
  tasks,
  onAddTask,
  onUpdateTask,
  onDeleteTask
}) {
  const [sortBy, setSortBy] = useState('deadline')
  const [editingTask, setEditingTask] = useState(null)

  function handleEditTask(task) {
    setEditingTask(task)

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  function handleSaveTask(updatedTask) {
    onUpdateTask(updatedTask)
    setEditingTask(null)
  }

  function handleCancelEdit() {
    setEditingTask(null)
  }

  function handleDeleteTask(task) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"?`
    )

    if (!confirmed) {
      return
    }

    onDeleteTask(task.id)

    if (editingTask?.id === task.id) {
      setEditingTask(null)
    }
  }

  const sortedTasks = [...tasks].sort((a, b) => {
    if (sortBy === 'importance') {
      return (
        importanceOrder[b.importance] -
        importanceOrder[a.importance] ||
        a.deadline.localeCompare(b.deadline)
      )
    }

    if (sortBy === 'hours') {
      return (
        a.estimatedHours - b.estimatedHours ||
        a.deadline.localeCompare(b.deadline)
      )
    }

    return a.deadline.localeCompare(b.deadline)
  })

  return (
    <section className="academic-work">
      <div className="academic-work-heading">
        <h1>Academic Work</h1>

        <p>
          Manage assignments, labs, tests and projects
          with deadlines and estimated workload.
        </p>
      </div>

      <TaskForm
        key={editingTask ? editingTask.id : 'new-task'}
        initialTask={editingTask}
        onAddTask={onAddTask}
        onSaveTask={handleSaveTask}
        onCancel={handleCancelEdit}
      />

      <section className="academic-task-section">
        <div className="task-section-heading">
          <h2>Academic Tasks ({tasks.length})</h2>

          <label>
            Sort by{' '}

            <select
              value={sortBy}
              onChange={(event) =>
                setSortBy(event.target.value)
              }
            >
              <option value="deadline">
                Due Date
              </option>

              <option value="importance">
                Importance
              </option>

              <option value="hours">
                Estimated Time
              </option>
            </select>
          </label>
        </div>

        <TaskList
          tasks={sortedTasks}
          onEditTask={handleEditTask}
          onDeleteTask={
            onDeleteTask ? handleDeleteTask : undefined
          }
        />
      </section>
    </section>
  )
}

export default AcademicWork