function getCurrentWeek() {
  const today = new Date()
  const monday = new Date(today)
  const daysSinceMonday = (today.getDay() + 6) % 7

  monday.setDate(today.getDate() - daysSinceMonday)
  monday.setHours(0, 0, 0, 0)

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)

    return {
      day: new Intl.DateTimeFormat('en', { weekday: 'short' })
        .format(date)
        .slice(0, 1),
      number: date.getDate(),
      isToday: date.toDateString() === today.toDateString(),
      hasWork: index < 5
    }
  })
}

export default function WeekPreview({ onOpenPlanner }) {
  const days = getCurrentWeek()

  return (
    <section className="dashboard-panel">
      <div className="dashboard-panel-heading">
        <div>
          <div className="dashboard-panel-kicker">MAKE SPACE FOR IT</div>
          <h2 className="dashboard-panel-title">This week</h2>
        </div>

        <button
          className="dashboard-text-button"
          type="button"
          onClick={onOpenPlanner}
        >
          Open planner <span aria-hidden="true">→</span>
        </button>
      </div>

      <div className="dashboard-week-days" aria-label="Current week">
        {days.map((day, index) => (
          <div
            className={`dashboard-week-day ${day.isToday ? 'is-today' : ''}`}
            key={`${day.number}-${index}`}
          >
            <span>{day.day}</span>
            <strong>{day.number}</strong>
            <i className={day.hasWork ? 'has-work' : ''} />
          </div>
        ))}
      </div>

      <div className="dashboard-week-divider" />

      <div className="dashboard-schedule-preview">
        <div className="dashboard-schedule-time">9:00</div>
        <div className="dashboard-schedule-event class-event">
          <span className="dashboard-event-dot" />
          <div>
            <strong>Classes</strong>
            <span>Fixed commitment · 9 AM–2 PM</span>
          </div>
        </div>

        <div className="dashboard-schedule-time">3:00</div>
        <div className="dashboard-schedule-event study-event">
          <span className="dashboard-event-dot" />
          <div>
            <strong>Open study time</strong>
            <span>Suggested opening · 3 PM–4 PM</span>
          </div>
        </div>

        <div className="dashboard-schedule-time">11:00</div>
        <div className="dashboard-schedule-event sleep-event">
          <span className="dashboard-event-dot" />
          <div>
            <strong>Sleep window</strong>
            <span>Protected time · 11 PM–7 AM</span>
          </div>
        </div>
      </div>

      <button
        className="dashboard-planner-link"
        type="button"
        onClick={onOpenPlanner}
      >
        See the full week <span aria-hidden="true">↗</span>
      </button>
    </section>
  )
}