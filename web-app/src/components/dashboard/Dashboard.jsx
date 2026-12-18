import './Dashboard.css'

function Dashboard({ tasks = [] }) {
  const pendingTasks = tasks.filter(
    (task) => task.status !== 'Completed'
  )

  // Get today's date at midnight
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Find the beginning of the next 7-day boundary
  const weekEnd = new Date(today)
  weekEnd.setDate(weekEnd.getDate() + 7)

  function getDeadlineDate(task) {
    return new Date(`${task.deadline}T00:00:00`)
  }

  // Count unfinished tasks due in the next 7 days
  const upcomingTasks = pendingTasks.filter((task) => {
    const deadline = getDeadlineDate(task)

    return deadline >= today && deadline < weekEnd
  })

  // Calculate total estimated hours
  const totalWorkload = pendingTasks.reduce(
    (total, task) => total + (Number(task.estimatedHours) || 0),
    0
  )

  // Higher numbers represent greater importance
  const importanceOrder = {
    High: 3,
    Medium: 2,
    Low: 1
  }

  // Sort by deadline, then importance
  const priorityTasks = [...pendingTasks]
    .sort((a, b) => {
      return (
        a.deadline.localeCompare(b.deadline) ||
        (importanceOrder[b.importance] || 0) -
          (importanceOrder[a.importance] || 0)
      )
    })
    .slice(0, 5)

  const summaryCards = [
    {
      title: 'Pending Tasks',
      value: pendingTasks.length,
      description: 'Unfinished academic tasks',
      icon: '📋'
    },
    {
      title: 'Upcoming Deadlines',
      value: upcomingTasks.length,
      description: 'Due in the next 7 days',
      icon: '📅'
    },
    {
      title: 'Estimated Workload',
      value: `${Number(totalWorkload.toFixed(2))} hrs`,
      description: 'Estimated time for unfinished tasks',
      icon: '⏳'
    },
    {
      title: 'Study Sessions',
      value: 0,
      description: 'Sessions planned this week',
      icon: '📚'
    }
  ]

  return (
    <section className="dashboard">
      <div className="dashboard-heading">
        <h1>Overview</h1>
        <p>
          Your academic workload, deadlines and study plans
          at a glance.
        </p>
      </div>

      <div className="dashboard-summary">
        {summaryCards.map((card) => (
          <article
            className="summary-card"
            key={card.title}
          >
            <div className="summary-icon">
              {card.icon}
            </div>

            <h2>{card.title}</h2>

            <div className="summary-value">
              {card.value}
            </div>

            <p>{card.description}</p>
          </article>
        ))}
      </div>

      <div className="dashboard-details">
        <section className="dashboard-panel">
          <h2>Priority Tasks</h2>

          <p>
            Your earliest deadlines appear first.
            Tasks with the same deadline are ordered
            by importance.
          </p>

          {priorityTasks.length === 0 ? (
            <div className="dashboard-empty">
              No pending tasks yet.
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}
            >
              {priorityTasks.map((task) => (
                <article
                  key={task.id}
                  style={{
                    padding: '14px',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px'
                  }}
                >
                  <h3
                    style={{
                      margin: '0 0 6px',
                      color: '#172033',
                      fontSize: '16px'
                    }}
                  >
                    {task.title}
                  </h3>

                  <p style={{ margin: '0 0 6px' }}>
                    {task.subject} · {task.type}
                  </p>

                  <p style={{ margin: '0 0 6px' }}>
                    Due{' '}
                    {getDeadlineDate(task).toLocaleDateString()}
                  </p>

                  <p style={{ margin: 0 }}>
                    {task.importance} importance ·{' '}
                    {task.estimatedHours} hrs
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="dashboard-panel">
          <h2>Upcoming Study Sessions</h2>

          <p>
            Your planned study sessions will appear here.
          </p>

          <div className="dashboard-empty">
            No study sessions planned yet.
          </div>
        </section>
      </div>
    </section>
  )
}

export default Dashboard