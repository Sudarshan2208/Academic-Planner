import './Dashboard.css'
import WeeklyWorkload from './WeeklyWorkload'

const metricIcons = [
  <><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/></>,
  <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-9 3v4"/></>,
  <><path d="M5 20h14M7 4h10M7 20c0-5 5-6 5-8s-5-3-5-8m10 16c0-5-5-6-5-8s5-3 5-8"/></>,
  <><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/></>
]

function Dashboard({
  tasks = [],
  studentProfile = null,
  sessions = []
}) {
  const pendingTasks = tasks.filter(
    (task) => task.status !== 'Completed'
  )

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const weekEnd = new Date(today)
  weekEnd.setDate(weekEnd.getDate() + 7)

  function getDeadlineDate(task) {
    return new Date(`${task.deadline}T00:00:00`)
  }

  function getSessionDate(session) {
    return new Date(
      `${session.date}T${session.startTime || '00:00'}`
    )
  }

  function formatSessionTime(session) {
    const date = getSessionDate(session)

    if (Number.isNaN(date.getTime())) {
      return 'Time unavailable'
    }

    return date.toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit'
    })
  }

  const upcomingTasks = pendingTasks.filter((task) => {
    const deadline = getDeadlineDate(task)

    return deadline >= today && deadline < weekEnd
  })

  const totalWorkload = pendingTasks.reduce(
    (total, task) =>
      total + (Number(task.estimatedHours) || 0),
    0
  )

  const importanceOrder = {
    High: 3,
    Medium: 2,
    Low: 1
  }

  const priorityTasks = [...pendingTasks]
    .sort((a, b) =>
      a.deadline.localeCompare(b.deadline) ||
      (importanceOrder[b.importance] || 0) -
        (importanceOrder[a.importance] || 0)
    )
    .slice(0, 5)

  const sessionsInNextSevenDays = sessions
    .filter((session) => {
      const start = getSessionDate(session)

      return start >= today && start < weekEnd
    })

  const upcomingSessions = sessions
    .filter((session) =>
      !session.completed &&
      getSessionDate(session) >= new Date()
    )
    .sort((a, b) =>
      getSessionDate(a) - getSessionDate(b)
    )
    .slice(0, 5)

  const studentName =
    studentProfile?.studentName?.trim() || ''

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
      value: sessionsInNextSevenDays.length,
      description: 'Sessions scheduled in the next 7 days',
      icon: '📚'
    }
  ]

  return (
    <section className="dashboard">
      <div className="dashboard-heading">
        <h1>
          {studentName
            ? `Welcome back, ${studentName}!`
            : 'Overview'}
        </h1>

        {studentProfile?.course ? (
          <p>
            {studentProfile.course}
            {studentProfile.semester
              ? ` · ${studentProfile.semester}`
              : ''}
            {studentProfile.collegeName
              ? ` · ${studentProfile.collegeName}`
              : ''}
          </p>
        ) : (
          <p>
            Your academic workload, deadlines and study
            plans at a glance.
          </p>
        )}
      </div>

      <div className="dashboard-summary">
        {summaryCards.map((card) => (
          <article
            className="summary-card"
            key={card.title}
          >
            <div
              className="summary-icon"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{metricIcons[summaryCards.indexOf(card)]}</svg>
            </div>

            <h2>{card.title}</h2>

            <div className="summary-value">
              {card.value}
            </div>

            <p>{card.description}</p>
          </article>
        ))}
      </div>

      <WeeklyWorkload sessions={sessions} />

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
            <div className="dashboard-item-list">
              {priorityTasks.map((task) => (
                <article
                  className="dashboard-item"
                  key={task.id}
                >
                  <h3>{task.title}</h3>

                  <p>
                    {task.subject} · {task.type}
                  </p>

                  <p>
                    Due{' '}
                    {getDeadlineDate(task).toLocaleDateString()}
                  </p>

                  <p>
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
            Your next unfinished study sessions appear here.
          </p>

          {upcomingSessions.length === 0 ? (
            <div className="dashboard-empty">
              No upcoming study sessions yet.
            </div>
          ) : (
            <div className="dashboard-item-list">
              {upcomingSessions.map((session) => (
                <article
                  className="dashboard-item"
                  key={session.id}
                >
                  <h3>{session.title}</h3>

                  <p>
                    {getSessionDate(session).toLocaleDateString(
                      [],
                      {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short'
                      }
                    )}
                  </p>

                  <p>
                    Starts at {formatSessionTime(session)}
                  </p>

                  <p>
                    Duration {session.durationMinutes} minutes
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  )
}

export default Dashboard

