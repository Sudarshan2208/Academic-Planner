import { useEffect, useRef, useState } from 'react'
import { Icon } from '../ui/Icon'
import './TopBar.css'

const PAGE_TITLES = {
  Overview: 'Overview',
  'Academic Work': 'Academic Work',
  Coursework: 'Coursework',
  'Study planner': 'Study Planner',
  'Personal goals': 'Personal Goals',
  'Workload insights': 'Workload Insights',
  'Sleep Settings': 'Time & Commitments',
  'Student Profile': 'Profile',
  'Admin Portal': 'Admin Console',
}

export default function TopBar({
  activePage,
  studentProfile,
  currentAccount = null,
  role = 'student',
  unreadCount = 0,
  onNavigate,
  onOpenNotifications,
  onOpenCommand,
  onOpenMobileNav,
  onBackToLogin,
  onResetLocalData,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  const [todayLabel] = useState(() =>
    new Intl.DateTimeFormat('en', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(new Date())
  )

  const name =
    currentAccount?.fullName ||
    studentProfile?.studentName?.trim() ||
    (role === 'admin' ? 'Admin' : 'Student')

  useEffect(() => {
    if (!menuOpen) return
    function closeOutside(event) {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false)
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuRef.current?.querySelector('button')?.focus()
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [menuOpen])

  function goTo(page) {
    setMenuOpen(false)
    onNavigate?.(page)
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="topbar-menu-btn"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
        >
          <Icon name="menu" size={18} />
        </button>
        <div className="topbar-context">
          <span className="topbar-scope font-mono">
            {role === 'admin' ? 'ADMIN' : 'STUDENT'}
          </span>
          <span className="topbar-divider">/</span>
          <strong>
            {role === 'admin' && activePage === 'Workload insights'
              ? 'Cohort Workload'
              : PAGE_TITLES[activePage] || activePage}
          </strong>
        </div>
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className="topbar-search-trigger"
          onClick={onOpenCommand}
          aria-label="Search or jump to page"
        >
          <Icon name="search" size={14} />
          <span className="topbar-search-text">Jump…</span>
          <kbd>Ctrl K</kbd>
        </button>

        <span className="topbar-date font-mono">{todayLabel}</span>

        <button
          type="button"
          className="topbar-icon-btn"
          onClick={onOpenNotifications}
          aria-label={`Notifications (${unreadCount} unread)`}
        >
          <Icon name="bell" size={16} />
          {unreadCount > 0 && (
            <span className="topbar-notif-badge">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        <div className="workspace-settings" ref={menuRef}>
          <button
            type="button"
            className="settings-trigger"
            aria-expanded={menuOpen}
            aria-controls="workspace-settings-panel"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <Icon name="settings" size={15} />
            <span className="settings-trigger-label">Settings</span>
          </button>

          {menuOpen && (
            <div id="workspace-settings-panel" className="settings-panel" role="menu">
              <div className="settings-person">
                <span className="settings-avatar">{name.charAt(0).toUpperCase()}</span>
                <div>
                  <strong>{name}</strong>
                  <small>{role === 'admin' ? 'Administrator' : 'Student account'}</small>
                </div>
              </div>
              {role === 'student' && (
                <>
                  <button type="button" role="menuitem" onClick={() => goTo('Student Profile')}>
                    <span>Profile details</span>
                    <Icon name="chevronRight" size={13} />
                  </button>
                  <button type="button" role="menuitem" onClick={() => goTo('Sleep Settings')}>
                    <span>Time &amp; commitments</span>
                    <Icon name="chevronRight" size={13} />
                  </button>
                  <div className="settings-sep" />
                </>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false)
                  onResetLocalData?.()
                }}
              >
                <span>Clear local data</span>
                <Icon name="trash" size={13} />
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false)
                  onBackToLogin?.()
                }}
              >
                <span>Sign out to home</span>
                <Icon name="logout" size={13} />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
