import { useEffect, useState } from 'react'
import { Icon } from './Icon'
import './ui.css'

const TYPE_ICON = {
  grade: 'award',
  deadline: 'clock',
  assignment: 'coursework',
  announcement: 'megaphone',
  submission: 'check',
}

const PREF_LABELS = [
  ['assignmentPublished', 'Assignment published', 'Alert when faculty publishes new coursework'],
  ['deadlineReminders', 'Deadline reminders', 'Upcoming due-date nudges before deadlines'],
  ['submissionUpdates', 'Submission confirmations', 'Receipts for initial and resubmitted work'],
  ['gradingFeedback', 'Grades & feedback', 'Instant notice when instructors post marks'],
  ['announcements', 'Course announcements', 'Broadcasts from enrolled subject faculty'],
  ['emailDigest', 'Weekly email digest', 'Planned with Supabase Edge Functions'],
]

function formatRelative(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function NotificationDrawer({
  open,
  notifications = [],
  prefs = {},
  onClose,
  onMarkRead,
  onMarkAllRead,
  onUpdatePrefs,
  onNavigate,
}) {
  const [tab, setTab] = useState('all')

  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const unreadCount = notifications.filter((n) => !n.read).length
  const visible =
    tab === 'unread' ? notifications.filter((n) => !n.read) : notifications

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="drawer-panel">
        <div className="drawer-header">
          <div>
            <p className="eyebrow">Alert center</p>
            <h2 id="notif-drawer-title">Notifications</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close notifications"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="notif-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'all'}
            className={`notif-tab ${tab === 'all' ? 'is-active' : ''}`}
            onClick={() => setTab('all')}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'unread'}
            className={`notif-tab ${tab === 'unread' ? 'is-active' : ''}`}
            onClick={() => setTab('unread')}
          >
            Unread ({unreadCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'prefs'}
            className={`notif-tab ${tab === 'prefs' ? 'is-active' : ''}`}
            onClick={() => setTab('prefs')}
          >
            Preferences
          </button>
        </div>

        <div className="drawer-body">
          {tab === 'prefs' ? (
            <div className="notif-pref-list">
              {PREF_LABELS.map(([key, label, desc]) => {
                const isOn = Boolean(prefs[key])
                return (
                  <div className="notif-pref-row" key={key}>
                    <div>
                      <strong>{label}</strong>
                      <small>{desc}</small>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isOn}
                      aria-label={label}
                      className={`toggle-switch ${isOn ? 'is-on' : ''}`}
                      onClick={() => onUpdatePrefs?.({ ...prefs, [key]: !isOn })}
                    />
                  </div>
                )
              })}
            </div>
          ) : visible.length === 0 ? (
            <div className="sched-empty">
              {tab === 'unread'
                ? 'All caught up — no unread notifications.'
                : 'No notifications recorded yet.'}
            </div>
          ) : (
            <div className="notif-list">
              {visible.map((item) => (
                <article
                  key={item.id}
                  className={`notif-item ${!item.read ? 'is-unread' : ''}`}
                >
                  <div className={`notif-item-icon is-${item.type}`}>
                    <Icon name={TYPE_ICON[item.type] || 'bell'} size={16} />
                  </div>
                  <div className="notif-item-body">
                    <div className="notif-item-head">
                      <strong>{item.title}</strong>
                      {!item.read && <span className="notif-dot" aria-label="Unread" />}
                    </div>
                    <p>{item.body}</p>
                    <div className="notif-item-meta">
                      <span>{formatRelative(item.created_at)}</span>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {!item.read && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => onMarkRead?.(item.id)}
                          >
                            Mark read
                          </button>
                        )}
                        {item.targetPage && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              onMarkRead?.(item.id)
                              onNavigate?.(item.targetPage)
                              onClose?.()
                            }}
                          >
                            Open
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {tab !== 'prefs' && unreadCount > 0 && (
          <div className="drawer-footer">
            <button type="button" className="btn btn-secondary" onClick={onMarkAllRead}>
              <Icon name="check" size={15} />
              Mark all as read
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
