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
import { Icon } from '../../components/ui/Icon'
import {
  formatDeadlineLabel,
  formatMinutesAsDuration,
  getDeadlineTone,
  normalizePortalAssignment,
} from '../../utils/taskAdapter'
import './academicPortal.css'

export function StudentPortalPage({
  portalData,
  currentAccount = null,
  onSubmitAssignment,
  onOpenScheduler,
  sessionsState,
  sleepSettings,
}) {
  const { user, profile, isStudent } = useAuth()
  const effectiveIsStudent = isStudent || currentAccount?.role === 'student' || Boolean(portalData)
  const currentStudentId = currentAccount?.id || user?.id || 'local-student'

  const hasPortalData = Boolean(portalData)
  const [loading, setLoading] = useState(!hasPortalData)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [enrollments, setEnrollments] = useState([])
  const [assignments, setAssignments] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [notifications, setNotifications] = useState([])
  const [notifPrefs, setNotifPrefs] = useState(null)

  const [tab, setTab] = useState('assignments')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null)
  const [draftFileName, setDraftFileName] = useState('')
  const [draftFile, setDraftFile] = useState(null)
  const [draftNotes, setDraftNotes] = useState('')
  const [schedulePreview, setSchedulePreview] = useState(null)

  const loadData = useCallback(async () => {
    if (!user || hasPortalData) {
      setLoading(false)
      return
    }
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
  }, [user, hasPortalData])

  useEffect(() => {
    if (isStudent && user && !hasPortalData) {
      loadData()
    } else {
      setLoading(false)
    }
  }, [isStudent, user, hasPortalData, loadData])

  const subjects = useMemo(
    () => (hasPortalData ? portalData.subjects || [] : enrollments.map((e) => e.subjects).filter(Boolean)),
    [hasPortalData, portalData, enrollments]
  )

  const allAssignments = useMemo(() => {
    if (hasPortalData) return portalData.assignments || []
    if (!profile?.department_id) return assignments
    return assignments.filter((a) => a.subjects?.department_id === profile.department_id)
  }, [hasPortalData, portalData, assignments, profile?.department_id])

  const allSubmissions = useMemo(
    () => (hasPortalData ? portalData.submissions || [] : submissions),
    [hasPortalData, portalData, submissions]
  )

  const allAnnouncements = useMemo(
    () => (hasPortalData ? portalData.announcements || [] : announcements),
    [hasPortalData, portalData, announcements]
  )

  const publishedAssignments = useMemo(
    () =>
      allAssignments
        .filter((a) => a.is_published && !a.is_archived)
        .filter((a) => subjectFilter === 'all' || a.subject_id === subjectFilter)
        .sort((a, b) => (a.due_at || '').localeCompare(b.due_at || '')),
    [allAssignments, subjectFilter]
  )

  const submissionByAssignment = useMemo(() => {
    const map = {}
    allSubmissions
      .filter((s) => !hasPortalData || s.student_id === currentStudentId)
      .forEach((s) => {
        map[s.assignment_id] = s
      })
    return map
  }, [allSubmissions, hasPortalData, currentStudentId])

  const mySubmissions = useMemo(
    () =>
      hasPortalData
        ? allSubmissions.filter((s) => s.student_id === currentStudentId)
        : allSubmissions,
    [allSubmissions, hasPortalData, currentStudentId]
  )

  const gradedAvg = useMemo(() => {
    const graded = mySubmissions.filter((s) => {
      const score = s.feedback?.score ?? s.submission_feedback?.score
      return typeof score === 'number'
    })
    if (graded.length === 0) return null
    const pctSum = graded.reduce((sum, s) => {
      const score = s.feedback?.score ?? s.submission_feedback?.score
      const asg = allAssignments.find((a) => a.id === s.assignment_id)
      return sum + (score / (asg?.max_score || 100)) * 100
    }, 0)
    return Math.round(pctSum / graded.length)
  }, [mySubmissions, allAssignments])

  const activeAssignment =
    allAssignments.find((a) => a.id === selectedAssignmentId) || null
  const activeSubmission = activeAssignment
    ? submissionByAssignment[activeAssignment.id] || null
    : null

  if (!effectiveIsStudent) {
    return (
      <div className="portal-card">
        <p className="portal-banner portal-banner-error">
          This view is only available for Student accounts.
        </p>
      </div>
    )
  }

  function openDetail(assignment) {
    setSelectedAssignmentId(assignment.id)
    setDraftFileName('')
    setDraftFile(null)
    setDraftNotes(submissionByAssignment[assignment.id]?.notes || '')
  }

  async function handleSubmission(e) {
    e.preventDefault()
    if (!activeAssignment) return
    setError('')
    setSuccess('')

    const fileLabel =
      draftFileName ||
      activeSubmission?.document_name ||
      `${activeAssignment.subjects?.code || 'WORK'}_Submission.pdf`

    if (onSubmitAssignment) {
      onSubmitAssignment({
        assignmentId: activeAssignment.id,
        studentId: currentStudentId,
        documentName: fileLabel,
        notes: draftNotes,
        existingSubmission: activeSubmission,
      })
      setDraftFileName('')
      setDraftFile(null)
      setSuccess(activeSubmission ? 'Submission updated.' : 'Assignment submitted.')
      return
    }

    if (!user) return
    if (!draftFile && !activeSubmission) {
      setError('Please select a file before submitting.')
      return
    }

    setBusyId(activeAssignment.id)
    try {
      await submitStudentAssignment({
        assignmentId: activeAssignment.id,
        studentId: user.id,
        file: draftFile,
        notes: draftNotes,
        existingSubmission: activeSubmission,
      })
      setDraftFileName('')
      setDraftFile(null)
      setSuccess(activeSubmission ? 'Submission updated.' : 'Assignment submitted.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Failed to submit assignment.')
    } finally {
      setBusyId(null)
    }
  }

  function handleAutoSchedule(assignment) {
    if (onOpenScheduler) {
      onOpenScheduler(normalizePortalAssignment(assignment, null))
      return
    }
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
          suggestions: prev.suggestions.filter((s) => s.tempId !== suggestion.tempId),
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

  async function handleTogglePref(key) {
    if (!notifPrefs || !user) return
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

  async function handleMarkRead(id) {
    try {
      await markNotificationRead(id)
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
    } catch (err) {
      setError(err.message || 'Failed to mark notification as read.')
    }
  }

  function statusBadge(sub) {
    if (!sub) return <span className="badge badge-warning">Pending</span>
    if (sub.status === 'graded') return <span className="badge badge-success">Graded</span>
    if (sub.status === 'resubmitted') return <span className="badge badge-info">Resubmitted</span>
    return <span className="badge badge-primary">Submitted</span>
  }

  return (
    <section className="portal-page">
      <header className="page-header is-coursework">
        <div className="page-header-copy">
          <p className="eyebrow">
            {currentAccount?.institution || 'Student Coursework Portal'}
            {currentAccount?.joinCodeUsed ? ` · Code ${currentAccount.joinCodeUsed}` : ''}
          </p>
          <h1>Coursework</h1>
          <p>
            Access subjects, published assignments, instructions, submission uploads, grades, feedback, and faculty announcements.
          </p>
        </div>
        {!hasPortalData && (
          <div className="page-header-actions">
            <button type="button" className="btn btn-secondary" onClick={loadData} disabled={loading}>
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        )}
      </header>

      {error && <div className="portal-banner portal-banner-error">{error}</div>}
      {success && <div className="portal-banner portal-banner-success">{success}</div>}

      <div className="portal-kpi-strip">
        <div className="portal-kpi-cell">
          <span>Subjects</span>
          <strong className="font-mono">{subjects.length}</strong>
        </div>
        <div className="portal-kpi-cell">
          <span>Published Work</span>
          <strong className="font-mono">
            {allAssignments.filter((a) => a.is_published && !a.is_archived).length}
          </strong>
        </div>
        <div className="portal-kpi-cell">
          <span>Submitted</span>
          <strong className="font-mono">{mySubmissions.length}</strong>
        </div>
        <div className="portal-kpi-cell">
          <span>Average Grade</span>
          <strong className="font-mono">{gradedAvg !== null ? `${gradedAvg}%` : '—'}</strong>
        </div>
      </div>

      {notifPrefs && (
        <div className="portal-card" style={{ marginBottom: '14px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
            {[
              ['in_app_enabled', 'In-App Notifications'],
              ['email_enabled', 'Email Reminders'],
              ['reminder_24h', '24h Reminder'],
              ['reminder_3h', '3h Reminder'],
            ].map(([key, label]) => (
              <label key={key} className="portal-checkbox">
                <input
                  type="checkbox"
                  checked={Boolean(notifPrefs[key])}
                  onChange={() => handleTogglePref(key)}
                />
                {label}
              </label>
            ))}
          </div>
        </div>
      )}

      {notifications.some((n) => !n.is_read) && (
        <div className="portal-card" style={{ marginBottom: '14px' }}>
          <div className="portal-list">
            {notifications
              .filter((n) => !n.is_read)
              .map((n) => (
                <div key={n.id} className="portal-item">
                  <div className="portal-item-top">
                    <div className="portal-item-title">{n.title}</div>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleMarkRead(n.id)}>
                      Mark Read
                    </button>
                  </div>
                  <div className="portal-item-meta">{n.message}</div>
                </div>
              ))}
          </div>
        </div>
      )}

      {schedulePreview && (
        <div className="portal-card" style={{ marginBottom: '14px' }}>
          <div className="portal-card-head">
            <h3>Auto-Schedule Preview: {schedulePreview.assignmentTitle}</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSchedulePreview(null)}>
              Close
            </button>
          </div>
          {schedulePreview.warning && (
            <div className="portal-banner portal-banner-error">{schedulePreview.warning}</div>
          )}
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
                  <div className="portal-card-actions">
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => handleAcceptSuggestion(s)}>
                      Accept
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleRejectSuggestion(s.tempId)}>
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="portal-tabs" role="tablist">
        {[
          ['assignments', 'Published Assignments', publishedAssignments.length],
          ['subjects', 'Subjects', subjects.length],
          ['submissions', 'Submissions & Grades', mySubmissions.length],
          ['announcements', 'Announcements', allAnnouncements.length],
        ].map(([id, label, count]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`portal-tab ${tab === id ? 'is-active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
            <span className="portal-tab-count">{count}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="portal-card">Loading your coursework...</div>
      ) : (
        <>
          {tab === 'assignments' && (
            <>
              {subjects.length > 0 && (
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <select
                    className="field-select"
                    style={{ width: 'auto', minWidth: '210px' }}
                    value={subjectFilter}
                    onChange={(e) => setSubjectFilter(e.target.value)}
                    aria-label="Filter assignments by subject"
                  >
                    <option value="all">All subjects</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {publishedAssignments.length === 0 ? (
                <div className="portal-card">
                  <h3>No published assignments yet</h3>
                  <p className="portal-card-desc">
                    Once your administrator publishes assignments, they will appear here with instructions and smart-scheduling shortcuts.
                  </p>
                </div>
              ) : (
                <div className="portal-grid">
                  {publishedAssignments.map((asg) => {
                    const sub = submissionByAssignment[asg.id]
                    const dueTone = getDeadlineTone(asg.due_at?.slice(0, 10), Boolean(sub))
                    return (
                      <article className="portal-card" key={asg.id}>
                        <div className="portal-card-head">
                          <div>
                            <span className="subject-card-code">{asg.subjects?.code || 'COURSE'}</span>
                            <h3>{asg.title}</h3>
                          </div>
                          {statusBadge(sub)}
                        </div>
                        <p className="portal-card-desc">{asg.description}</p>
                        <div className="portal-meta-row">
                          <span className={`text-${dueTone === 'neutral' ? 'info' : dueTone}`}>
                            {formatDeadlineLabel(asg.due_at?.slice(0, 10))}
                          </span>
                          <span>{formatMinutesAsDuration(asg.estimated_effort_minutes || 120)} est.</span>
                          <span>{asg.max_score || 100} pts</span>
                        </div>
                        <div className="portal-card-actions">
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => openDetail(asg)}>
                            {sub ? 'View submission' : 'Inspect & submit'}
                          </button>
                          {!sub && (
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleAutoSchedule(asg)}>
                              Suggest plan
                            </button>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'subjects' && (
            subjects.length === 0 ? (
              <div className="portal-card">
                <h3>No subjects listed yet</h3>
                <p className="portal-card-desc">
                  Enrolled courses published by your institution administrator will appear here.
                </p>
              </div>
            ) : (
              <div className="portal-grid">
                {subjects.map((subj) => (
                  <article className="portal-card" key={subj.id}>
                    <div className="portal-card-head">
                      <div>
                        <span className="subject-card-code">{subj.code}</span>
                        <h3>{subj.name}</h3>
                      </div>
                      <span className="badge badge-primary font-mono">{subj.credits || 3} credits</span>
                    </div>
                    <p className="portal-card-desc">{subj.instructor || 'Faculty'}</p>
                  </article>
                ))}
              </div>
            )
          )}

          {tab === 'submissions' && (
            <div className="portal-table-wrap folio-card">
              <table className="portal-table">
                <thead>
                  <tr>
                    <th>Assignment</th>
                    <th>Document</th>
                    <th>Status</th>
                    <th>Submitted</th>
                    <th>Grade</th>
                    <th>Feedback</th>
                  </tr>
                </thead>
                <tbody>
                  {mySubmissions.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '32px' }}>
                        No submissions uploaded yet.
                      </td>
                    </tr>
                  ) : (
                    mySubmissions.map((sub) => {
                      const asg = allAssignments.find((a) => a.id === sub.assignment_id)
                      const fb = sub.feedback || sub.submission_feedback
                      return (
                        <tr key={sub.id}>
                          <td><strong>{asg?.title || sub.assignments?.title || 'Assignment'}</strong></td>
                          <td>
                            <span className="portal-file-chip" style={{ padding: '4px 8px' }}>
                              <Icon name="paperclip" size={12} />
                              {sub.document_name || 'Attachment'}
                            </span>
                            {sub.document_path && (
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ marginLeft: '6px' }}
                                onClick={() => downloadSubmissionFile(sub.document_path)}
                              >
                                Download
                              </button>
                            )}
                          </td>
                          <td>{statusBadge(sub)}</td>
                          <td className="font-mono" style={{ fontSize: '12px' }}>
                            {new Date(sub.submitted_at).toLocaleDateString()}
                          </td>
                          <td className="font-mono">
                            {fb ? `${fb.score ?? '—'} / ${asg?.max_score || 100}` : 'Pending'}
                          </td>
                          <td>{fb?.feedback_text || 'Awaiting review'}</td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'announcements' && (
            allAnnouncements.length === 0 ? (
              <div className="portal-card">
                <h3>No announcements yet</h3>
                <p className="portal-card-desc">
                  Updates posted by your faculty administrator will display here.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {allAnnouncements.map((ann) => (
                  <article key={ann.id} className={`portal-ann-card folio-card ${ann.pinned ? 'is-pinned' : ''}`}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span className="subject-card-code">{ann.subjectCode || ann.departments?.code || 'NOTICE'}</span>
                      {ann.pinned && <span className="badge badge-warning">Pinned</span>}
                    </div>
                    <h3>{ann.title}</h3>
                    <p>{ann.body}</p>
                  </article>
                ))}
              </div>
            )
          )}
        </>
      )}

      {activeAssignment && (
        <div
          className="drawer-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedAssignmentId(null)
          }}
        >
          <div className="drawer-panel drawer-panel-wide">
            <div className="drawer-header">
              <div>
                <p className="eyebrow">
                  {activeAssignment.subjects?.code} · {activeAssignment.max_score || 100} pts
                </p>
                <h2>{activeAssignment.title}</h2>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setSelectedAssignmentId(null)}
                aria-label="Close detail"
              >
                <Icon name="close" size={18} />
              </button>
            </div>
            <div className="drawer-body">
              <div className="portal-detail-section">
                <h4>Instructions</h4>
                <p>{activeAssignment.instructions || activeAssignment.description}</p>
                {activeAssignment.attachment_path && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: '8px' }}
                    onClick={() => downloadAssignmentAttachment(activeAssignment.attachment_path)}
                  >
                    Download Attachment
                  </button>
                )}
              </div>
              <form onSubmit={handleSubmission} className="portal-form-stack">
                <label className="portal-file-drop">
                  <Icon name="upload" size={18} />
                  <span>{draftFileName ? `Selected: ${draftFileName}` : 'Attach document to upload'}</span>
                  <input
                    type="file"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null
                      setDraftFile(f)
                      setDraftFileName(f?.name || '')
                    }}
                  />
                </label>
                <label className="field-label">
                  Notes
                  <textarea
                    className="field-textarea"
                    value={draftNotes}
                    onChange={(e) => setDraftNotes(e.target.value)}
                    placeholder="Submission notes…"
                  />
                </label>
                <button type="submit" className="btn btn-primary" disabled={busyId === activeAssignment.id}>
                  {busyId === activeAssignment.id
                    ? 'Submitting...'
                    : activeSubmission
                      ? 'Resubmit work'
                      : 'Submit work'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}