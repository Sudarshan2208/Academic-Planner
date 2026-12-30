import './sidebar.css'

const navigationGroups = [
  { title: 'Workspace', items: [
    ['Overview', 'overview'],
    ['Academic Work', 'book'],
    ['Study planner', 'calendar'],
    ['Personal goals', 'target']
  ] },
  { title: 'Insights', items: [
    ['Workload insights', 'chart']
  ] },
  { title: 'Preferences', items: [
    ['Sleep Settings', 'moon'],
    ['Student Profile', 'user']
  ] }
]

const icons = {
  overview: <><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></>,
  book: <><path d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Z"/><path d="M12 6v13"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h3m3 0h3"/></>,
  target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
  chart: <><path d="M4 20h16M7 16v-5m5 5V5m5 11V8"/></>,
  moon: <path d="M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z"/>,
  user: <><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>
}

export default function Sidebar({ activePage, onNavigate, studentProfile = null }) {
  const name = studentProfile?.studentName?.trim() || 'Student'
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none"><path d="m5 12 11-6 11 6-11 6L5 12Z" fill="currentColor"/><path d="M9 16v6l7 4 7-4v-6l-7 4-7-4Z" fill="currentColor"/></svg>
        </div>
        <div><div className="sidebar-brand-name">Academic Planner</div><div className="sidebar-brand-caption">Student workspace</div></div>
      </div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        {navigationGroups.map((group) => (
          <div className="sidebar-group" key={group.title}>
            <div className="sidebar-section-label">{group.title}</div>
            {group.items.map(([label, icon]) => (
              <button key={label} type="button"
                className={`sidebar-nav-item ${activePage === label ? 'is-active' : ''}`}
                aria-current={activePage === label ? 'page' : undefined}
                onClick={() => onNavigate(label)}>
                <svg className="sidebar-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[icon]}</svg>
                <span>{label}</span>
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-profile">
        <div className="sidebar-avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</div>
        <div className="sidebar-profile-info">
          <div className="sidebar-profile-name">{name}</div>
          <div className="sidebar-profile-caption">{studentProfile?.course || 'Academic workspace'}</div>
        </div>
      </div>
    </aside>
  )
}
