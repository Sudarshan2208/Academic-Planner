import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import {
  downloadAssignmentAttachment,
  downloadSubmissionFile,
  fetchAnnouncements,
  fetchAssignments,
  fetchMyEnrollments,
  fetchMyNotifications,
  fetchMySubmissions,
  fetchNotificationPreferences,
  markNotificationRead,
  submitStudentAssignment,
  upsertNotificationPreferences,
} from '../../services/academicService'
import { generateAssignmentStudySuggestions } from '../study-planner/utils/workloadScheduler'
import './academicPortal.css'

export function StudentPortalPage({ sessionsState, sleepSettings }) {
  const { user, profile, isStudent } = useAuth()
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [enrollments, setEnrollments] = useState([])
  const [assignments, setAssignments] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [notifications, setNotifications] = useState([])
  const [notifPrefs, setNotifPrefs] = useState(null)

  // Auto-schedule state
  const [schedulePreview, setSchedulePreview] = useState(null)
  const [selectedFiles, setSelectedFiles] = useState({})
  const [notesByAssignment, setNotesByAssignment] = useState({})

  const loadData = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError('')
    try {
      const [enrs, assigns, subs, anns, notifs, prefs] = await Promise.all([
        fetchMyEnrollments(user.id),
        fetchAssignments(),
        fetchMySubmissions(user.id),
        fetchAnnouncements(),
        fetchMyNotifications(user.id),
        fetchNotificationPreferences(user.id),
      ])
      setEnrollments(enrs)
      setAssignments(assigns)
      setSubmissions(subs)
      setAnnouncements(anns)
      setNotifications(notifs)
      setNotifPrefs(prefs)
    } catch (err) {
      setError(err.message || 'Failed to load coursework and announcements.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (isStudent && user) {
      loadData()
    }
  }, [isStudent, user, loadData])

  const relevantAssignments = useMemo(() => {
    if (!profile?.department_id) return assignments
    return assignments.filter(
      (a) => a.subjects?.department_id === profile.department_id
    )
  }, [assignments, profile?.department_id])

  const submissionByAssignmentId = useMemo(() => {
    const map = {}
    for (const sub of submissions) {
      map[sub.assignment_id] = sub
    }
    return map
  }, [submissions])

  if (!isStudent) {
    async function handleTogglePref(key) {
    if (!notifPrefs || !user) return
    setError('')
    try {
      const updated = await upsertNotificationPreferences({
        ...notifPrefs,
        user_id: user.id,
        [key]: !notifPrefs[key],
      })
      setNotifPrefs(updated)
      setSuccess('Notification preferences updated.')
    } catch (err) {
      setError(err.message || 'Failed to update preferences.')
    }
  }

  function handleAutoSchedule(assignment) {
    setError('')
    setSuccess('')
    const result = generateAssignmentStudySuggestions({
      assignment,
      effortMinutes: assignment.estimated_effort_minutes || 60,
      existingSessions: sessionsState?.sessions || [],
      sleepSettings,
    })
    setSchedulePreview({ assignmentTitle: assignment.title, ...result })
  }

  function handleAcceptSuggestion(suggestion) {
    if (!sessionsState?.addSession) return
    sessionsState.addSession({
      title: suggestion.title,
      date: suggestion.date,
      startTime: suggestion.startTime,
      durationMinutes: suggestion.durationMinutes,
      linkedTaskId: suggestion.linkedTaskId,
      linkedGoalId: '',
    })
    setSchedulePreview((prev) =>
      prev
        ? {
            ...prev,
            suggestions: prev.suggestions.filter(
              (s) => s.tempId !== suggestion.tempId
            ),
          }
        : null
    )
    setSuccess(`Scheduled "${suggestion.title}" on ${suggestion.date} at ${suggestion.startTime}.`)
  }

  function handleRejectSuggestion(tempId) {
    setSchedulePreview((prev) =>
      prev
        ? {
            ...prev,
            suggestions: prev.suggestions.filter((s) => s.tempId !== tempId),
          }
        : null
    )
  }

  return (
      <div className="portal-card">
        <p className="portal-banner portal-banner-error">
          This view is only available for Student accounts.
        </p>
      </div>
    )
  }

  async function handleSubmitAssignment(assignmentId) {
    setError('')
    setSuccess('')
    const existing = submissionByAssignmentId[assignmentId] || null
    const file = selectedFiles[assignmentId] || null
    const notes = notesByAssignment[assignmentId] ?? existing?.notes ?? ''

    if (!file && !existing) {
      setError('Please select a file before submitting.')
      return
    }

    setBusyId(assignmentId)
    try {
      await submitStudentAssignment({
        assignmentId,
        studentId: user.id,
        file,
        notes,
        existingSubmission: existing,
      })
      setSelectedFiles((prev) => ({ ...prev, [assignmentId]: null }))
      setSuccess(existing ? 'Submission updated.' : 'Assignment submitted.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Failed to submit assignment.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleDownload(documentPath) {
    setError('')
    try {
      await downloadSubmissionFile(documentPath)
    } catch (err) {
      setError(err.message || 'Unable to download file.')
    }
  }

  async function handleMarkRead(id) {
    try {
      await markNotificationRead(id)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      )
    } catch (err) {
      setError(err.message || 'Failed to mark notification as read.')
    }
  }

  async function handleTogglePref(key) {
    if (!notifPrefs || !user) return
    setError('')
    try {
      const updated = await upsertNotificationPreferences({
        ...notifPrefs,
        user_id: user.id,
        [key]: !notifPrefs[key],
      })
      setNotifPrefs(updated)
      setSuccess('Notification preferences updated.')
    } catch (err) {
      setError(err.message || 'Failed to update preferences.')
    }
  }

  function handleAutoSchedule(assignment) {
    setError('')
    setSuccess('')
    const result = generateAssignmentStudySuggestions({
      assignment,
      effortMinutes: assignment.estimated_effort_minutes || 60,
      existingSessions: sessionsState?.sessions || [],
      sleepSettings,
    })
    setSchedulePreview({ assignmentTitle: assignment.title, ...result })
  }

  function handleAcceptSuggestion(suggestion) {
    if (!sessionsState?.addSession) return
    sessionsState.addSession({
      title: suggestion.title,
      date: suggestion.date,
      startTime: suggestion.startTime,
      durationMinutes: suggestion.durationMinutes,
      linkedTaskId: suggestion.linkedTaskId,
      linkedGoalId: '',
    })
    setSchedulePreview((prev) =>
      prev
        ? {
            ...prev,
            suggestions: prev.suggestions.filter(
              (s) => s.tempId !== suggestion.tempId
            ),
          }
        : null
    )
    setSuccess(`Scheduled "${suggestion.title}" on ${suggestion.date} at ${suggestion.startTime}.`)
  }

  function handleRejectSuggestion(tempId) {
    setSchedulePreview((prev) =>
      prev
        ? {
            ...prev,
            suggestions: prev.suggestions.filter((s) => s.tempId !== tempId),
          }
        : null
    )
  }

  return (
    <div className="portal-container">
      <div className="portal-header">
        <div>
          <h1 className="portal-title">My Assignments &amp; Announcements</h1>
          <p className="portal-subtitle">
            View enrolled subject assignments, instructions, attachments, deadlines, and feedback.
          </p>
        </div>
        <button type="button" className="portal-btn" onClick={loadData} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && <div className="portal-banner portal-banner-error">{error}</div>}
      {success && <div className="portal-banner portal-banner-success">{success}</div>}

      {loading ? (
        <div className="portal-card">Loading your coursework...</div>
      ) : (
        <div className="portal-grid">
          <div className="portal-card">
            <h2>Enrolled Subjects ({enrollments.length})</h2>
            {enrollments.length === 0 ? (
              <p className="portal-empty">
                You are not enrolled in any subjects yet. Contact an Admin to be enrolled.
              </p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {enrollments.map((enr) => (
                  <span key={enr.id} className="portal-badge portal-badge-published">
                    {enr.subjects?.code} — {enr.subjects?.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          {notifPrefs && (
            <div className="portal-card">
              <h2>Notification Preferences</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                <label className="portal-checkbox">
                  <input
                    type="checkbox"
                    checked={notifPrefs.in_app_enabled}
                    onChange={() => handleTogglePref('in_app_enabled')}
                  />
                  In-App Notifications
                </label>
                <label className="portal-checkbox">
                  <input
                    type="checkbox"
                    checked={notifPrefs.email_enabled}
                    onChange={() => handleTogglePref('email_enabled')}
                  />
                  Email Reminders
                </label>
                <label className="portal-checkbox">
                  <input
                    type="checkbox"
                    checked={notifPrefs.reminder_24h}
                    onChange={() => handleTogglePref('reminder_24h')}
                  />
                  24h Deadline Reminder
                </label>
                <label className="portal-checkbox">
                  <input
                    type="checkbox"
                    checked={notifPrefs.reminder_3h}
                    onChange={() => handleTogglePref('reminder_3h')}
                  />
                  3h Deadline Reminder
                </label>
              </div>
            </div>
          )}

          {notifications.length > 0 && (
            <div className="portal-card">
              <h2>Notifications ({notifications.filter((n) => !n.is_read).length} unread)</h2>
              <div className="portal-list">
                {notifications.map((n) => (
                  <div key={n.id} className="portal-item">
                    <div className="portal-item-top">
                      <div className="portal-item-title">{n.title}</div>
                      {!n.is_read && (
                        <button
                          type="button"
                          className="portal-btn"
                          style={{ padding: '4px 8px' }}
                          onClick={() => handleMarkRead(n.id)}
                        >
                          Mark Read
                        </button>
                      )}
                    </div>
                    <div className="portal-item-meta">{n.message}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="portal-card">
            <h2>Announcements ({announcements.length})</h2>
            {announcements.length === 0 ? (
              <p className="portal-empty">No announcements at this time.</p>
            ) : (
              <div className="portal-list">
                {announcements.map((ann) => (
                  <div key={ann.id} className="portal-item">
                    <div className="portal-item-top">
                      <div className="portal-item-title">{ann.title}</div>
                      <span className="portal-badge">
                        {ann.departments ? ann.departments.code : 'Global'}
                      </span>
                    </div>
                    <div className="portal-item-meta">{ann.body}</div>
                    <div className="portal-item-meta">
                      Published: {new Date(ann.published_at).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {schedulePreview && (
            <div className="portal-card">
              <div className="portal-item-top">
                <h2>Auto-Schedule Preview: {schedulePreview.assignmentTitle}</h2>
                <button
                  type="button"
                  className="portal-btn"
                  onClick={() => setSchedulePreview(null)}
                >
                  Close
                </button>
              </div>
              {schedulePreview.warning && (
                <div className="portal-banner portal-banner-error" style={{ marginBottom: '12px' }}>
                  {schedulePreview.warning}
                </div>
              )}
              {schedulePreview.suggestions.length === 0 ? (
                <p className="portal-empty">No remaining suggested sessions.</p>
              ) : (
                <div className="portal-list">
                  {schedulePreview.suggestions.map((s) => (
                    <div key={s.tempId} className="portal-item">
                      <div className="portal-item-top">
                        <div>
                          <div className="portal-item-title">{s.title}</div>
                          <div className="portal-item-meta">
                            {s.date} at {s.startTime} ({s.durationMinutes} min)
                          </div>
                        </div>
                        <div className="portal-actions">
                          <button
                            type="button"
                            className="portal-btn portal-btn-primary"
                            onClick={() => handleAcceptSuggestion(s)}
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            className="portal-btn portal-btn-danger"
                            onClick={() => handleRejectSuggestion(s.tempId)}
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="portal-card">
            <h2>My Assignments ({relevantAssignments.length})</h2>
            {relevantAssignments.length === 0 ? (
              <p className="portal-empty">No published assignments found for your enrolled subjects.</p>
            ) : (
              <div className="portal-list">
                {relevantAssignments.map((a) => {
                  const sub = submissionByAssignmentId[a.id]
                  const fb = sub?.submission_feedback
                  const isBusy = busyId === a.id
                  const dueTime = new Date(a.due_at).getTime()
                  const nowTime = Date.now()
                  const isOverdue = !sub && dueTime < nowTime
                  const isUpcoming = !sub && dueTime >= nowTime && dueTime - nowTime <= 3 * 24 * 60 * 60 * 1000
                  const statusLabel = sub
                    ? sub.status
                    : isOverdue
                      ? 'Overdue'
                      : isUpcoming
                        ? 'Upcoming'
                        : 'Pending'

                  async function handleTogglePref(key) {
    if (!notifPrefs || !user) return
    setError('')
    try {
      const updated = await upsertNotificationPreferences({
        ...notifPrefs,
        user_id: user.id,
        [key]: !notifPrefs[key],
      })
      setNotifPrefs(updated)
      setSuccess('Notification preferences updated.')
    } catch (err) {
      setError(err.message || 'Failed to update preferences.')
    }
  }

  function handleAutoSchedule(assignment) {
    setError('')
    setSuccess('')
    const result = generateAssignmentStudySuggestions({
      assignment,
      effortMinutes: assignment.estimated_effort_minutes || 60,
      existingSessions: sessionsState?.sessions || [],
      sleepSettings,
    })
    setSchedulePreview({ assignmentTitle: assignment.title, ...result })
  }

  function handleAcceptSuggestion(suggestion) {
    if (!sessionsState?.addSession) return
    sessionsState.addSession({
      title: suggestion.title,
      date: suggestion.date,
      startTime: suggestion.startTime,
      durationMinutes: suggestion.durationMinutes,
      linkedTaskId: suggestion.linkedTaskId,
      linkedGoalId: '',
    })
    setSchedulePreview((prev) =>
      prev
        ? {
            ...prev,
            suggestions: prev.suggestions.filter(
              (s) => s.tempId !== suggestion.tempId
            ),
          }
        : null
    )
    setSuccess(`Scheduled "${suggestion.title}" on ${suggestion.date} at ${suggestion.startTime}.`)
  }

  function handleRejectSuggestion(tempId) {
    setSchedulePreview((prev) =>
      prev
        ? {
            ...prev,
            suggestions: prev.suggestions.filter((s) => s.tempId !== tempId),
          }
        : null
    )
  }

  return (
                    <div key={a.id} className="portal-item">
                      <div className="portal-item-top">
                        <div>
                          <div className="portal-item-title">{a.title}</div>
                          <div className="portal-item-meta">
                            {a.subjects?.code} — {a.subjects?.name} | Due:{' '}
                            {new Date(a.due_at).toLocaleString()} | Max Score:{' '}
                            {a.max_score ?? '—'}
                            {a.estimated_effort_minutes
                              ? ` | Est. Effort: ${a.estimated_effort_minutes} min`
                              : ''}
                          </div>
                        </div>
                        <span
                          className={`portal-badge ${
                            sub?.status === 'graded'
                              ? 'portal-badge-graded'
                              : sub
                                ? 'portal-badge-published'
                                : 'portal-badge-draft'
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      {a.description && (
                        <div className="portal-item-meta">{a.description}</div>
                      )}
                      {a.instructions && (
                        <div className="portal-item-meta">
                          <strong>Instructions:</strong> {a.instructions}
                        </div>
                      )}
                      {a.attachment_path && (
                        <div>
                          <button
                            type="button"
                            className="portal-btn"
                            style={{ padding: '4px 10px' }}
                            onClick={() => downloadAssignmentAttachment(a.attachment_path)}
                          >
                            Download Assignment Attachment
                          </button>
                        </div>
                      )}

                      {sub && (
                        <div className="portal-item-meta">
                          <strong>Submitted:</strong>{' '}
                          {new Date(sub.submitted_at).toLocaleString()}{' '}
                          <button
                            type="button"
                            className="portal-btn"
                            style={{ marginLeft: '8px', padding: '4px 8px' }}
                            onClick={() => handleDownload(sub.document_path)}
                          >
                            Download My File
                          </button>
                        </div>
                      )}

                      {fb && (
                        <div className="portal-item-meta">
                          <strong>Grade:</strong> {fb.score ?? '—'} /{' '}
                          {a.max_score ?? '—'} — <strong>Feedback:</strong>{' '}
                          {fb.feedback_text}
                        </div>
                      )}

                      <div className="portal-form" style={{ marginTop: '8px' }}>
                        <div className="portal-field">
                          <label htmlFor={`file-${a.id}`}>
                            {sub ? 'Replace Document (optional)' : 'Upload Document'}
                          </label>
                          <input
                            id={`file-${a.id}`}
                            type="file"
                            onChange={(e) =>
                              setSelectedFiles((prev) => ({
                                ...prev,
                                [a.id]: e.target.files?.[0] || null,
                              }))
                            }
                          />
                        </div>
                        <div className="portal-field">
                          <label htmlFor={`notes-${a.id}`}>Notes (optional)</label>
                          <input
                            id={`notes-${a.id}`}
                            type="text"
                            value={notesByAssignment[a.id] ?? sub?.notes ?? ''}
                            onChange={(e) =>
                              setNotesByAssignment((prev) => ({
                                ...prev,
                                [a.id]: e.target.value,
                              }))
                            }
                            placeholder="Optional submission notes..."
                          />
                        </div>
                        <div className="portal-actions">
                          <button
                            type="button"
                            className="portal-btn portal-btn-primary"
                            disabled={isBusy}
                            onClick={() => handleSubmitAssignment(a.id)}
                          >
                            {isBusy
                              ? 'Submitting...'
                              : sub
                                ? 'Resubmit Assignment'
                                : 'Submit Assignment'}
                          </button>
                          {!sub && (
                            <button
                              type="button"
                              className="portal-btn"
                              onClick={() => handleAutoSchedule(a)}
                            >
                              Auto-Schedule Study
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
