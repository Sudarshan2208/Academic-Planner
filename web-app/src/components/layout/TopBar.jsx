import './TopBar.css'
import { useAuth } from '../../hooks/useAuth'

export default function TopBar({ activePage }) {
  const { profile, role, signOut } = useAuth()
  const today = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  }).format(new Date())

  const avatarLetter =
    profile?.full_name?.trim()?.[0]?.toUpperCase() ||
    (role === 'admin' ? 'A' : 'S')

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

        <div
          className="topbar-avatar"
          aria-label={role === 'admin' ? 'Admin workspace' : 'Student workspace'}
          title={profile?.email || ''}
        >
          {avatarLetter}
        </div>

        <button
          type="button"
          onClick={signOut}
          style={{
            padding: '6px 10px',
            borderRadius: '7px',
            border: '1px solid var(--color-border)',
            background: 'var(--color-surface)',
            color: 'var(--color-text)',
            cursor: 'pointer',
            fontSize: '0.8rem',
            fontWeight: 600,
          }}
        >
          Sign out
        </button>
      </div>
    </header>
  )
}