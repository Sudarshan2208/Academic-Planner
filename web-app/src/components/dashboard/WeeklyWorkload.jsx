import './weeklyWorkload.css'

export default function WeeklyWorkload({ sessions = [] }) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setHours(12, 0, 0, 0)
    date.setDate(date.getDate() + index)
    const key = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
    const matching = sessions.filter((session) => session.date === key)
    const minutes = matching.reduce((sum, session) => sum + Math.max(0, Number(session.durationMinutes) || 0), 0)
    const completed = matching.filter((session) => session.completed).reduce((sum, session) => sum + Math.max(0, Number(session.durationMinutes) || 0), 0)
    return { key, label: date.toLocaleDateString(undefined, { weekday: 'short' }), minutes, completed }
  })
  const maximum = Math.max(60, ...days.map((day) => day.minutes))
  const total = days.reduce((sum, day) => sum + day.minutes, 0)
  const hours = (minutes) => Number((minutes / 60).toFixed(1))

  return (
    <section className="weekly-workload" aria-label="Study workload for the next seven days">
      <header className="weekly-workload-header">
        <div>
          <p className="weekly-eyebrow">STUDY ACTIVITY</p>
          <h2>Workload outlook</h2>
          <p>Scheduled study time over the next 7 days</p>
        </div>
        <div className="weekly-total"><strong>{hours(total)}</strong> hrs planned</div>
      </header>
      <div className="weekly-bars" role="list">
        {days.map((day, index) => (
          <div className="weekly-day" role="listitem" key={day.key}
            aria-label={`${day.label}: ${day.minutes} minutes scheduled, ${day.completed} completed`}>
            <span className="weekly-value">{hours(day.minutes)}h</span>
            <div className="weekly-track" aria-hidden="true">
              <div className="weekly-bar" style={{ height: `${day.minutes / maximum * 100}%` }}>
                <div className="weekly-completed" style={{ height: `${day.minutes ? day.completed / day.minutes * 100 : 0}%` }} />
              </div>
            </div>
            <span className={index === 0 ? 'weekly-label is-today' : 'weekly-label'}>{index === 0 ? 'Today' : day.label}</span>
          </div>
        ))}
      </div>
      <div className="weekly-legend">
        <span><i className="weekly-dot" /> Planned</span>
        <span><i className="weekly-dot is-completed" /> Completed</span>
      </div>
    </section>
  )
}
