import './Sidebar.css'

const navigationItems = [
  { label: 'Overview', icon: '◫' },
  { label: 'Academic Work', icon: '▤' },
  { label: 'Study planner', icon: '▦' },
  { label: 'Personal goals', icon: '◎' },
  { label: 'Workload insights', icon: '⌁' }
]

export default function Sidebar({ activePage, onNavigate }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-mark">AP</div>
        <div className="sidebar-brand-name">Academic-Planner</div>
      </div>

      <div className="sidebar-section-label">YOUR SPACE</div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {navigationItems.map((item) => (
          <button
            key={item.label}
            type="button"
            className={`sidebar-nav-item ${
              activePage === item.label ? 'is-active' : ''
            }`}
            aria-current={activePage === item.label ? 'page' : undefined}
            onClick={() => onNavigate(item.label)}
          >
            <span className="sidebar-nav-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-spacer" />

      <section className="sidebar-sleep-card" aria-label="Sleep settings">
        <div className="sidebar-sleep-icon" aria-hidden="true">☾</div>
        <div>
          <div className="sidebar-sleep-title">Sleep window</div>
          <div className="sidebar-sleep-time">11:00 PM — 7:00 AM</div>
        </div>
        <span className="sidebar-sleep-lock" aria-hidden="true">●</span>
      </section>

      <div className="sidebar-profile">
        <div className="sidebar-avatar" aria-hidden="true">S</div>
        <div>
          <div className="sidebar-profile-name">Student</div>
          <div className="sidebar-profile-caption">Academic workspace</div>
        </div>
      </div>
    </aside>
  )
}