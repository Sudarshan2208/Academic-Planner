import { Icon } from '../ui/Icon'
import { useAuth } from '../../hooks/useAuth'
import './sidebar.css'

export default function Sidebar({
  activePage,
  onNavigate,
  studentProfile = null,
  currentAccount = null,
  isIndependent = false,
  role: propRole = 'student',
  counts = {},
  isOpen = false,
  onClose,
  onSignOut,
}) {
  const { profile, role: authRole, signOut } = useAuth()
  const role = authRole || propRole || 'student'

  const displayName =
    profile?.full_name?.trim() ||
    currentAccount?.fullName ||
    studentProfile?.studentName?.trim() ||
    (role === 'admin' ? 'Admin' : 'Student')

  const caption =
    role === 'admin'
      ? currentAccount?.department || currentAccount?.institution || 'Faculty Console'
      : studentProfile?.course
        ? `${studentProfile.course}${studentProfile.semester ? ` · ${studentProfile.semester}` : ''}`
        : currentAccount?.institution || 'Student Workspace'

  const studentGroups = [
    {
      title: 'Workspace',
      items: [
        { id: 'Overview', label: 'Overview', icon: 'overview', tone: 'overview' },
        { id: 'Academic Work', label: 'Academic Work', icon: 'work', tone: 'work', count: counts.pendingTasks },
        ...(!isIndependent
          ? [{ id: 'Coursework', label: 'Coursework', icon: 'coursework', tone: 'coursework', count: counts.openAssignments }]
          : []),
      ],
    },
    {
      title: 'Planning',
      items: [
        { id: 'Study planner', label: 'Study Planner', icon: 'calendar', tone: 'planner', count: counts.todaySessions },
        { id: 'Personal goals', label: 'Personal Goals', icon: 'goals', tone: 'goals' },
        { id: 'Workload insights', label: 'Workload Insights', icon: 'insights', tone: 'insights' },
      ],
    },
    {
      title: 'Preferences',
      items: [
        { id: 'Sleep Settings', label: 'Sleep Settings', icon: 'moon', tone: 'sleep' },
        { id: 'Student Profile', label: 'Profile', icon: 'user', tone: 'overview' },
      ],
    },
  ]

  const adminGroups = [
    {
      title: 'Administration',
      items: [
        { id: 'Admin Portal', label: 'Admin Console', icon: 'shield', tone: 'admin', count: counts.pendingReviews },
        { id: 'Workload insights', label: 'Cohort Workload', icon: 'insights', tone: 'insights' },
      ],
    },
  ]

  const groups = role === 'admin' ? adminGroups : studentGroups

  function handleSelect(pageId) {
    onNavigate?.(pageId)
    onClose?.()
  }

  async function handleSignOut() {
    onClose?.()
    if (onSignOut) {
      await onSignOut()
    } else {
      await signOut()
    }
  }

  return (
    <>
      {isOpen && <div className="sidebar-scrim" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar ${isOpen ? 'is-open' : ''}`} aria-label="Primary sidebar">
        <div className="sidebar-brand">
          <span className="sidebar-brand-square" aria-hidden="true" />
          <div className="sidebar-brand-text">
            <div className="sidebar-brand-name">Academic Planner</div>
            <div className="sidebar-brand-caption">
              {role === 'admin'
                ? 'Admin / Faculty'
                : isIndependent
                  ? 'Personal Student'
                  : 'Student Edition'}
            </div>
          </div>
          <button
            type="button"
            className="sidebar-mobile-close"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {groups.map((group) => (
            <div className="sidebar-group" key={group.title}>
              <div className="sidebar-section-label">{group.title}</div>
              {group.items.map((item) => {
                const isActive = activePage === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`sidebar-nav-item ${isActive ? 'is-active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleSelect(item.id)}
                  >
                    <Icon name={item.icon} size={16} className={`sidebar-nav-icon is-${item.tone}`} />
                    <span className="sidebar-nav-label">{item.label}</span>
                    {Number(item.count) > 0 && (
                      <span className="sidebar-nav-count font-mono">{item.count}</span>
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-spacer" />

        <button type="button" className="sidebar-signout" onClick={handleSignOut}>
          <Icon name="logout" size={14} />
          <span>Sign out</span>
        </button>

        <div className="sidebar-profile">
          <div className="sidebar-avatar" aria-hidden="true">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div className="sidebar-profile-info">
            <div className="sidebar-profile-name">{displayName}</div>
            <div className="sidebar-profile-caption">{caption}</div>
          </div>
        </div>
      </aside>
    </>
  )
}