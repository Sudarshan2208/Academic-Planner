const upcomingItems = [
  {
    subject: 'DATABASE SYSTEMS',
    title: 'Lab report: indexing and queries',
    due: 'Tomorrow · 11:59 PM',
    effort: '2.5 hours',
    importance: 'High',
    color: 'violet'
  },
  {
    subject: 'BIOLOGY',
    title: 'Cellular respiration review',
    due: 'Thursday · 9:00 AM',
    effort: '1.5 hours',
    importance: 'Medium',
    color: 'green'
  },
  {
    subject: 'DESIGN STUDIO',
    title: 'Project draft and references',
    due: 'Friday · 5:00 PM',
    effort: '4 hours',
    importance: 'High',
    color: 'orange'
  }
]

export default function UpcomingAcademicWork({ onViewAll }) {
  return (
    <section className="dashboard-panel">
      <div className="dashboard-panel-heading">
        <div>
          <div className="dashboard-panel-kicker">STAY A STEP AHEAD</div>
          <h2 className="dashboard-panel-title">Upcoming academic work</h2>
        </div>

        <button
          className="dashboard-text-button"
          type="button"
          onClick={onViewAll}
        >
          View all <span aria-hidden="true">→</span>
        </button>
      </div>

      <div className="dashboard-deadline-list">
        {upcomingItems.map((item, index) => (
          <article className="dashboard-deadline-row" key={item.title}>
            <div
              className={`dashboard-subject-marker ${item.color}`}
              aria-hidden="true"
            >
              0{index + 1}
            </div>

            <div className="dashboard-deadline-main">
              <div className="dashboard-subject-name">{item.subject}</div>
              <div className="dashboard-deadline-title">{item.title}</div>
              <div className="dashboard-deadline-meta">
                <span>{item.due}</span>
                <span className="dashboard-meta-dot">·</span>
                <span>{item.effort}</span>
              </div>
            </div>

            <span
              className={`dashboard-importance ${item.importance.toLowerCase()}`}
            >
              {item.importance}
            </span>
          </article>
        ))}
      </div>
    </section>
  )
}