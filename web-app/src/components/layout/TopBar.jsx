import { useEffect, useRef, useState } from 'react'
import './TopBar.css'

export default function TopBar({ activePage, studentProfile, onNavigate, onBackToLogin }) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  const name = studentProfile?.studentName?.trim() || 'Student'
  const today = new Intl.DateTimeFormat('en', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date())

  useEffect(() => {
    if (!open) return
    function closeOutside(event) {
      if (!menuRef.current?.contains(event.target)) setOpen(false)
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setOpen(false)
        menuRef.current?.querySelector('button')?.focus()
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  function goTo(page) {
    setOpen(false)
    onNavigate?.(page)
  }

  return (
    <header className="topbar">
      <div className="topbar-context"><span>Student workspace</span><span className="topbar-divider">/</span><strong>{activePage}</strong></div>
      <div className="topbar-actions">
        <span className="topbar-date">{today}</span>
        <div className="workspace-settings" ref={menuRef}>
          <button type="button" className="settings-trigger" aria-expanded={open} aria-controls="workspace-settings-panel" onClick={() => setOpen(!open)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="17" r="2" fill="currentColor"/></svg>
            <span>Settings</span>
          </button>
          {open && <div id="workspace-settings-panel" className="settings-panel">
            <div className="settings-person"><span className="settings-avatar">{name.charAt(0).toUpperCase()}</span><div><strong>{name}</strong><small>Workspace preferences</small></div></div>
            <button type="button" onClick={() => goTo('Student Profile')}>Student profile <span>›</span></button>
            <button type="button" onClick={() => goTo('Sleep Settings')}>Sleep settings <span>›</span></button>
            <button type="button" onClick={() => { setOpen(false); onBackToLogin?.() }}>Return to welcome <span>›</span></button>
          </div>}
        </div>
      </div>
    </header>
  )
}
