import { useState } from 'react'
import './academic-work.css'

import AcademicTaskRow from './AcademicTaskRow.jsx'
import TaskForm from './TaskForm.jsx'
import { sampleAcademicTasks } from './sampleTasks.js'
import {
  getEstimatedWorkloadHours,
  getOpenAcademicTasks,
  getTasksDueThisWeek,
  sortAcademicTasks
} from './academicWorkRules.js'

const taskTypes = [
  'Assignment',
  'Lab work',
  'Internal test',
  'Exam preparation',
  'Project',
  'Other'
]

export default function AcademicWorkPage() {
  const [tasks, setTasks] = useState(sampleAcademicTasks)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('open')
  const [sortBy, setSortBy] = useState('recommended')
  const [isFormOpen, setIsFormOpen] = useState(false)

  const openTasks = getOpenAcademicTasks(tasks)
  const workloadHours = getEstimatedWorkloadHours(tasks)
  const dueThisWeek = getTasksDueThisWeek(tasks)
  const highImportanceCount = openTasks.filter(
    (task) => task.importance === 'high'
  ).length

  const visibleTasks = sortAcademicTasks(
    tasks.filter((task) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'open' && task.status !== 'completed') ||
        (statusFilter === 'completed' && task.status === 'completed')

      const matchesType =
        typeFilter === 'all' || task.type === typeFilter

      const searchText = `${task.title} ${task.subject} ${task.type}`
        .toLowerCase()
        .trim()

      const matchesSearch = searchText.includes(search.toLowerCase().trim())

      return matchesStatus && matchesType && matchesSearch
    }),
    sortBy
  )

  function addTask(taskDetails) {
    const newTask = {
      id: crypto.randomUUID(),
      ...taskDetails,
      status: 'pending'
    }

    setTasks((currentTasks) => [newTask, ...currentTasks])
    setIsFormOpen(false)
  }

  function toggleTaskComplete(taskId) {
    setTasks((currentTasks) =>
      currentTasks.map((task) => {
        if (task.id !== taskId) return task

        return {
          ...task,
          status: task.status === 'completed' ? 'pending' : 'completed'
        }
      })
    )
  }

  function deleteTask(taskId) {
    const shouldDelete = window.confirm(
      'Remove this academic item from the list?'
    )

    if (!shouldDelete) return

    setTasks((currentTasks) =>
      currentTasks.filter((task) => task.id !== taskId)
    )
  }

  return (
    <div className="academic-work-page">
      <section className="academic-work-heading">
        <div>
          <div className="academic-work-eyebrow">DEADLINES AND SUBMISSIONS</div>
          <h1 className="academic-work-title">Academic work</h1>
          <p className="academic-work-subtitle">
            Track important work, submission dates, and the time each item may
            take.
          </p>
        </div>

        <button
          className="academic-work-add-button"
          type="button"
          onClick={() => setIsFormOpen(true)}
        >
          ＋ Add academic work
        </button>
      </section>

      <section className="academic-work-summary" aria-label="Academic workload">
        <article className="academic-work-summary-card">
          <div className="academic-work-summary-label">OPEN ITEMS</div>
          <div className="academic-work-summary-value">
            {openTasks.length}
          </div>
          <div className="academic-work-summary-detail">
            {highImportanceCount} high importance
          </div>
        </article>

        <article className="academic-work-summary-card">
          <div className="academic-work-summary-label">DUE THIS WEEK</div>
          <div className="academic-work-summary-value">
            {dueThisWeek.length}
          </div>
          <div className="academic-work-summary-detail">
            Upcoming academic deadlines
          </div>
        </article>

        <article className="academic-work-summary-card">
          <div className="academic-work-summary-label">
            ESTIMATED TIME REMAINING
          </div>
          <div className="academic-work-summary-value">
            {workloadHours.toFixed(1)} hrs
          </div>
          <div className="academic-work-summary-detail">
            Based on unfinished items
          </div>
        </article>
      </section>

      <section className="academic-work-toolbar" aria-label="Task controls">
        <input
          className="academic-work-search"
          type="search"
          placeholder="Search titles, subjects, and types"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search academic work"
        />

        <select
          className="academic-work-filter"
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
          aria-label="Filter by work type"
        >
          <option value="all">All work types</option>
          {taskTypes.map((type) => (
            <option value={type} key={type}>
              {type}
            </option>
          ))}
        </select>

        <select
          className="academic-work-filter"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter by completion status"
        >
          <option value="open">Open items</option>
          <option value="completed">Completed items</option>
          <option value="all">All statuses</option>
        </select>

        <select
          className="academic-work-filter"
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value)}
          aria-label="Sort academic work"
        >
          <option value="recommended">Recommended order</option>
          <option value="due-date">Due date: earliest first</option>
          <option value="importance">Importance: highest first</option>
        </select>
      </section>

      <section className="academic-work-list" aria-label="Academic tasks">
        <div className="academic-work-list-heading">
          <span>TASK</span>
          <span>SUBJECT</span>
          <span>DEADLINE</span>
          <span>TIME REQUIRED</span>
          <span>IMPORTANCE / ACTION</span>
        </div>

        {visibleTasks.length > 0 ? (
          visibleTasks.map((task) => (
            <AcademicTaskRow
              key={task.id}
              task={task}
              onToggleComplete={toggleTaskComplete}
              onDelete={deleteTask}
            />
          ))
        ) : (
          <div className="academic-work-empty">
            <strong>No matching academic work</strong>
            Try changing the filters or add an academic task.
          </div>
        )}
      </section>

      {isFormOpen && (
        <TaskForm
          onSave={addTask}
          onCancel={() => setIsFormOpen(false)}
        />
      )}
    </div>
  )
}