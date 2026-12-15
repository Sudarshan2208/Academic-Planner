import './TopBar.css'

export default function TopBar({ activePage }) {
  const today = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  }).format(new Date())

  return (
    <header className="topbar">
      <div className="topbar-context">
        <span>ACADEMIC-PLANNER</span>
        <span className="topbar-divider">/</span>
        <strong>{activePage.toUpperCase()}</strong>
      </div>

      <div className="topbar-actions">
        <div className="topbar-date">
          <span className="topbar-date-icon" aria-hidden="true">◷</span>
          <span>{today}</span>
        </div>

        <button
          className="topbar-notification"
          type="button"
          aria-label="Notifications"
          title="Notifications"
        >
          ♧
          <span className="topbar-notification-dot" aria-hidden="true" />
        </button>

        <div className="topbar-avatar" aria-label="Student profile">
          S
        </div>
      </div>
    </header>
  )
}