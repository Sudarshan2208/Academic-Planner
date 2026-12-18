function TaskList({
  tasks,
  onEditTask,
  onDeleteTask
}) {
  if (tasks.length === 0) {
    return (
      <div className="task-empty-state">
        <h3>No Academic Tasks Yet</h3>

        <p>
          Add an assignment, lab, test or project
          using the form above.
        </p>
      </div>
    )
  }

  return (
    <div className="task-list">
      {tasks.map((task) => (
        <article className="task-card" key={task.id}>
          <div className="task-card-header">
            <div>
              <h3>{task.title}</h3>

              <p className="task-subject">
                {task.subject}
              </p>
            </div>

            <span className="task-type">
              {task.type}
            </span>
          </div>

          <div className="task-card-details">
            <p>
              <strong>Deadline</strong>

              <span>
                {new Date(
                  `${task.deadline}T00:00:00`
                ).toLocaleDateString()}
              </span>
            </p>

            <p>
              <strong>Importance</strong>

              <span
                className={`importance-${task.importance.toLowerCase()}`}
              >
                {task.importance}
              </span>
            </p>

            <p>
              <strong>Estimated Time</strong>

              <span>
                {task.estimatedHours} hrs
              </span>
            </p>

            <p>
              <strong>Status</strong>

              <span>
                {task.status}
              </span>
            </p>
          </div>

          <div className="task-card-actions">
            {onEditTask && (
              <button
                type="button"
                className="task-edit-button"
                onClick={() => onEditTask(task)}
              >
                Edit Task
              </button>
            )}

            {onDeleteTask && (
              <button
                type="button"
                className="task-delete-button"
                onClick={() => onDeleteTask(task)}
              >
                Delete Task
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  )
}

export default TaskList