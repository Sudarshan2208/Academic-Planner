import { useMemo, useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import { DatePicker } from '../../components/ui/DatePicker'
import { generateInviteCode } from '../../storage/portalStorage'
import {
  formatDeadlineLabel,
  formatMinutesAsDuration,
  toISODate,
} from '../../utils/taskAdapter'
import './academicPortal.css'

export function AdminPortalPage({
  portalData,
  currentAccount = null,
  onCreateAssignment,
  onTogglePublishAssignment,
  onToggleArchiveAssignment,
  onGradeSubmission,
  onCreateAnnouncement,
  onAddSubject,
  onDeleteSubject,
  onCreateInviteCode,
  onToggleInviteCode,
}) {
  const [tab, setTab] = useState('slots')
  const [activeSubjectId, setActiveSubjectId] = useState('')
  const [publishModalOpen, setPublishModalOpen] = useState(false)
  const [addSubjectOpen, setAddSubjectOpen] = useState(false)

  // Submission Tracker Drawer (Who submitted vs. Who didn't)
  const [trackingAssignmentId, setTrackingAssignmentId] = useState(null)
  const [trackerFilter, setTrackerFilter] = useState('all') // 'all' | 'submitted' | 'pending' | 'graded'
  const [trackerSearch, setTrackerSearch] = useState('')

  // Inline grading inside tracker drawer
  const [reviewSub, setReviewSub] = useState(null)
  const [gradeScore, setGradeScore] = useState('')
  const [gradeText, setGradeText] = useState('')

  // Invite codes
  const [codeLabel, setCodeLabel] = useState('')
  const [codePrefix, setCodePrefix] = useState(
    () => currentAccount?.department?.slice(0, 4).toUpperCase() || ''
  )
  const [copiedId, setCopiedId] = useState(null)

  // Forms
  const [asgForm, setAsgForm] = useState({
    subject_id: '',
    title: '',
    type: 'Assignment',
    dueDate: '',
    estimatedHours: '2',
    max_score: '40',
    description: '',
    instructions: '',
    attachment_name: '',
    is_published: true,
  })
  const [asgError, setAsgError] = useState('')
  const [subjForm, setSubjForm] = useState({ name: '', code: '', credits: '3', instructor: '' })
  const [annForm, setAnnForm] = useState({
    subject_id: '',
    title: '',
    body: '',
    pinned: false,
  })

  const inviteCodes = useMemo(
    () => portalData.inviteCodes || [],
    [portalData.inviteCodes]
  )

  const selectedSubject = useMemo(() => {
    if (portalData.subjects.length === 0) return null
    return (
      portalData.subjects.find((s) => s.id === activeSubjectId) ||
      portalData.subjects[0]
    )
  }, [portalData.subjects, activeSubjectId])

  const students = useMemo(() => portalData.students || [], [portalData.students])

  const metrics = useMemo(() => {
    const published = portalData.assignments.filter((a) => a.is_published && !a.is_archived)
    const pendingReviews = portalData.submissions.filter((s) => s.status !== 'graded')
    const totalExpected = students.length * published.length
    const totalSubmitted = portalData.submissions.filter((s) =>
      published.some((a) => a.id === s.assignment_id)
    ).length
    const notSubmittedTotal = Math.max(0, totalExpected - totalSubmitted)

    const bySubject = portalData.subjects.map((subj) => {
      const subjPublished = portalData.assignments.filter(
        (a) => a.subject_id === subj.id && a.is_published && !a.is_archived
      )
      const subjAll = portalData.assignments.filter((a) => a.subject_id === subj.id)
      const asgIds = new Set(subjPublished.map((a) => a.id))
      const expected = students.length * subjPublished.length
      const received = portalData.submissions.filter((s) => asgIds.has(s.assignment_id)).length
      const rate = expected > 0 ? Math.min(100, Math.round((received / expected) * 100)) : 0
      return {
        subj,
        publishedCount: subjPublished.length,
        totalCount: subjAll.length,
        received,
        expected,
        rate,
      }
    })

    return {
      subjectCount: portalData.subjects.length,
      studentCount: students.length,
      publishedCount: published.length,
      pendingReviewsCount: pendingReviews.length,
      notSubmittedTotal,
      activeCodesCount: inviteCodes.filter((c) => c.active).length,
      bySubject,
    }
  }, [portalData, students, inviteCodes])

  // Helper: per-assignment submission vs missing breakdown
  function getAssignmentStats(assignmentId) {
    const subs = portalData.submissions.filter((s) => s.assignment_id === assignmentId)
    const submittedIds = new Set(subs.map((s) => s.student_id))
    const missingCount = students.filter((st) => !submittedIds.has(st.id)).length
    const gradedCount = subs.filter((s) => s.status === 'graded').length
    const total = Math.max(students.length, subs.length)
    const pct = total > 0 ? Math.round((subs.length / total) * 100) : 0
    return {
      subs,
      submittedCount: subs.length,
      missingCount,
      gradedCount,
      total,
      pct,
    }
  }

  const trackedAssignment = useMemo(
    () => portalData.assignments.find((a) => a.id === trackingAssignmentId) || null,
    [portalData.assignments, trackingAssignmentId]
  )

  const trackerRows = useMemo(() => {
    if (!trackedAssignment) return []
    const subs = portalData.submissions.filter(
      (s) => s.assignment_id === trackedAssignment.id
    )
    const subByStudentId = new Map(subs.map((s) => [s.student_id, s]))

    const combined = students.map((st) => {
      const sub = subByStudentId.get(st.id) || null
      return {
        key: st.id,
        name: st.full_name,
        email: st.email,
        usn: st.student_identifier || '—',
        submission: sub,
        state: sub ? (sub.status === 'graded' ? 'graded' : 'submitted') : 'pending',
      }
    })

    // Include any submissions whose student record isn't in students list yet
    subs.forEach((sub) => {
      if (!students.some((st) => st.id === sub.student_id)) {
        combined.push({
          key: sub.id,
          name: sub.student_name || 'Student',
          email: '',
          usn: sub.student_identifier || '—',
          submission: sub,
          state: sub.status === 'graded' ? 'graded' : 'submitted',
        })
      }
    })

    const q = trackerSearch.trim().toLowerCase()
    return combined.filter((row) => {
      if (trackerFilter === 'submitted' && !row.submission) return false
      if (trackerFilter === 'pending' && row.submission) return false
      if (trackerFilter === 'graded' && row.state !== 'graded') return false
      if (q) {
        const hay = `${row.name} ${row.usn} ${row.email}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [trackedAssignment, portalData.submissions, students, trackerFilter, trackerSearch])

  function openPublishForSubject(subjectId) {
    setAsgError('')
    setAsgForm({
      subject_id: subjectId || selectedSubject?.id || portalData.subjects[0]?.id || '',
      title: '',
      type: 'Assignment',
      dueDate: '',
      estimatedHours: '2',
      max_score: '40',
      description: '',
      instructions: '',
      attachment_name: '',
      is_published: true,
    })
    setPublishModalOpen(true)
  }

  function submitNewAssignment(e) {
    e.preventDefault()
    setAsgError('')
    const todayISO = toISODate(new Date())
    if (!asgForm.subject_id) {
      setAsgError('Select a subject slot.')
      return
    }
    if (!asgForm.title.trim()) {
      setAsgError('Enter a work title.')
      return
    }
    if (!asgForm.dueDate) {
      setAsgError('Choose a deadline date from the calendar.')
      return
    }
    if (asgForm.dueDate < todayISO) {
      setAsgError('Due date cannot be in the past.')
      return
    }
    onCreateAssignment?.({
      subject_id: asgForm.subject_id,
      title: asgForm.title.trim(),
      description: asgForm.description.trim(),
      instructions: asgForm.instructions.trim() || asgForm.description.trim(),
      due_at: `${asgForm.dueDate}T23:59:00`,
      estimated_effort_minutes: Math.round((Number(asgForm.estimatedHours) || 2) * 60),
      max_score: Number(asgForm.max_score) || 100,
      type: asgForm.type,
      attachment_name: asgForm.attachment_name || '',
      is_published: asgForm.is_published,
    })
    setActiveSubjectId(asgForm.subject_id)
    setPublishModalOpen(false)
  }

  function submitNewSubject(e) {
    e.preventDefault()
    if (!subjForm.name.trim() || !subjForm.code.trim()) return
    onAddSubject?.({
      name: subjForm.name.trim(),
      code: subjForm.code.trim().toUpperCase(),
      credits: Number(subjForm.credits) || 3,
      instructor: subjForm.instructor.trim() || currentAccount?.fullName || 'Faculty',
      department_id: portalData.departments[0]?.id || 'dept-main',
    })
    setSubjForm({ name: '', code: '', credits: '3', instructor: '' })
    setAddSubjectOpen(false)
  }

  function handleGenerateCode(e) {
    e.preventDefault()
    const code = generateInviteCode(codePrefix || currentAccount?.department || 'GEN')
    onCreateInviteCode?.({
      id: `code-${Date.now()}`,
      code,
      label: codeLabel.trim() || 'Student Cohort',
      institution: currentAccount?.institution || '',
      createdBy: currentAccount?.fullName || 'Admin',
      createdAt: new Date().toISOString(),
      active: true,
      usedCount: 0,
    })
    setCodeLabel('')
  }

  function handleCopyCode(item) {
    navigator.clipboard?.writeText(item.code).catch(() => {})
    setCopiedId(item.id)
    window.setTimeout(() => setCopiedId(null), 1600)
  }

  function submitAnnouncement(e) {
    e.preventDefault()
    if (!annForm.title.trim() || !annForm.body.trim()) return
    onCreateAnnouncement?.({
      ...annForm,
      subject_id: annForm.subject_id || '',
    })
    setAnnForm({ subject_id: '', title: '', body: '', pinned: false })
  }

  function openGrading(sub) {
    setReviewSub(sub)
    setGradeScore(sub.feedback ? String(sub.feedback.score) : '')
    setGradeText(sub.feedback?.feedback_text || '')
  }

  function saveGrade(e) {
    e.preventDefault()
    if (!reviewSub) return
    const asg = portalData.assignments.find((a) => a.id === reviewSub.assignment_id)
    const max = asg?.max_score || 100
    const numeric = Math.max(0, Math.min(max, Number(gradeScore) || 0))
    onGradeSubmission?.(reviewSub.id, numeric, gradeText.trim())
    setReviewSub(null)
  }

  const slotAssignments = selectedSubject
    ? portalData.assignments
        .filter((a) => a.subject_id === selectedSubject.id)
        .sort((a, b) => (a.due_at || '').localeCompare(b.due_at || ''))
    : []

  return (
    <section className="portal-page">
      <header className="page-header is-admin">
        <div className="page-header-copy">
          <p className="eyebrow">
            {currentAccount?.institution || 'Faculty & Administration Console'}
          </p>
          <h1>Admin Console</h1>
          <p>
            Publish work inside subject slots and track exactly which students have submitted and who hasn&apos;t.
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setAddSubjectOpen(true)}
          >
            <Icon name="plus" size={14} />
            New subject slot
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={portalData.subjects.length === 0}
            onClick={() => openPublishForSubject(selectedSubject?.id)}
          >
            <Icon name="upload" size={14} />
            Publish work
          </button>
        </div>
      </header>

      <div className="portal-kpi-strip">
        <div className="portal-kpi-cell">
          <span>Subject Slots</span>
          <strong className="font-mono">{metrics.subjectCount}</strong>
        </div>
        <div className="portal-kpi-cell">
          <span>Published Work</span>
          <strong className="font-mono">{metrics.publishedCount}</strong>
        </div>
        <div className="portal-kpi-cell">
          <span>Students Joined</span>
          <strong className="font-mono">{metrics.studentCount}</strong>
        </div>
        <div className="portal-kpi-cell">
          <span>Missing Submissions</span>
          <strong
            className="font-mono"
            style={{ color: metrics.notSubmittedTotal > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}
          >
            {metrics.notSubmittedTotal}
          </strong>
        </div>
      </div>

      <div className="portal-tabs" role="tablist">
        {[
          ['slots', 'Subject Slots & Tracking', portalData.subjects.length],
          ['codes', 'Invite Codes', metrics.activeCodesCount],
          ['announcements', 'Announcements', portalData.announcements.length],
          ['analytics', 'Analytics', null],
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
            {count !== null && <span className="portal-tab-count">{count}</span>}
          </button>
        ))}
      </div>

      {/* MAIN WORKFLOW: SUBJECT SLOTS + PUBLISH WORK + TRACK SUBMISSIONS */}
      {tab === 'slots' && (
        portalData.subjects.length === 0 ? (
          <div className="portal-empty-hero folio-card">
            <Icon name="coursework" size={28} />
            <h2>Create your first Subject Slot</h2>
            <p>
              Each subject (e.g., CS-301 Data Structures, CS-304 DBMS) gets its own slot where you publish assignments, labs, tests, or projects and track who submitted and who didn&apos;t.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setAddSubjectOpen(true)}
            >
              <Icon name="plus" size={14} />
              Add first subject slot
            </button>
          </div>
        ) : (
          <div className="slot-workspace">
            {/* LEFT: SUBJECT SLOT LIST */}
            <aside className="slot-sidebar folio-card" aria-label="Subject slots">
              <div className="slot-sidebar-head">
                <strong>Subject Slots</strong>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setAddSubjectOpen(true)}
                >
                  <Icon name="plus" size={12} />
                  Add
                </button>
              </div>

              <div className="slot-list">
                {metrics.bySubject.map(({ subj, publishedCount, received, expected, rate }) => {
                  const isActive = selectedSubject?.id === subj.id
                  return (
                    <button
                      type="button"
                      key={subj.id}
                      className={`slot-item ${isActive ? 'is-active' : ''}`}
                      onClick={() => setActiveSubjectId(subj.id)}
                    >
                      <div className="slot-item-top">
                        <span className="subject-card-code">{subj.code}</span>
                        <span className="font-mono slot-item-count">
                          {publishedCount} work{publishedCount === 1 ? '' : 's'}
                        </span>
                      </div>
                      <strong className="slot-item-name">{subj.name}</strong>
                      <div className="slot-item-bar-row">
                        <div className="slot-mini-bar">
                          <div style={{ width: `${rate}%` }} />
                        </div>
                        <span className="font-mono">
                          {expected > 0 ? `${received}/${expected}` : '—'}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </aside>

            {/* RIGHT: SELECTED SUBJECT SLOT WORK BOARD */}
            {selectedSubject && (
              <div className="slot-board folio-card">
                <div className="slot-board-head">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span className="subject-card-code">{selectedSubject.code}</span>
                      <span className="badge">{selectedSubject.credits} credits</span>
                      <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                        {selectedSubject.instructor}
                      </span>
                    </div>
                    <h2>{selectedSubject.name}</h2>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openPublishForSubject(selectedSubject.id)}
                    >
                      <Icon name="plus" size={13} />
                      Publish work in {selectedSubject.code}
                    </button>
                    {onDeleteSubject && (
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-sm"
                        onClick={() => onDeleteSubject(selectedSubject.id)}
                        title="Remove subject slot"
                      >
                        <Icon name="trash" size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {slotAssignments.length === 0 ? (
                  <div className="panel-empty-box" style={{ margin: '16px 0 4px' }}>
                    <p>No work published inside <strong>{selectedSubject.code}</strong> yet.</p>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openPublishForSubject(selectedSubject.id)}
                    >
                      <Icon name="upload" size={13} />
                      Publish first assignment / lab
                    </button>
                  </div>
                ) : (
                  <div className="slot-work-list">
                    {slotAssignments.map((asg) => {
                      const stats = getAssignmentStats(asg.id)
                      return (
                        <article className="slot-work-card" key={asg.id}>
                          <div className="slot-work-top">
                            <div className="slot-work-title-group">
                              <div className="slot-work-badges">
                                <span className="badge badge-info">{asg.type}</span>
                                {asg.is_archived ? (
                                  <span className="badge">Archived</span>
                                ) : asg.is_published ? (
                                  <span className="badge badge-success">Published</span>
                                ) : (
                                  <span className="badge badge-warning">Draft</span>
                                )}
                                <span className="badge font-mono">
                                  {formatDeadlineLabel(asg.due_at?.slice(0, 10))}
                                </span>
                                <span className="badge font-mono">{asg.max_score} pts</span>
                              </div>
                              <h3>{asg.title}</h3>
                              {asg.description && <p>{asg.description}</p>}
                            </div>

                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => {
                                setTrackerFilter('all')
                                setTrackerSearch('')
                                setTrackingAssignmentId(asg.id)
                              }}
                            >
                              Track Submissions
                            </button>
                          </div>

                          {/* Submission vs Missing Progress Bar */}
                          <div className="slot-tracker-bar">
                            <div className="slot-tracker-stats font-mono">
                              <span className="text-success">
                                <strong>{stats.submittedCount}</strong> Submitted
                              </span>
                              <span className={stats.missingCount > 0 ? 'text-danger' : 'text-muted'}>
                                <strong>{stats.missingCount}</strong> Not submitted
                              </span>
                              <span>
                                <strong>{stats.gradedCount}</strong> Graded
                              </span>
                              <span style={{ marginLeft: 'auto' }}>
                                {stats.pct}% complete
                              </span>
                            </div>
                            <div className="slot-progress-track">
                              <div
                                className="slot-progress-fill"
                                style={{ width: `${stats.pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="slot-work-actions">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => onTogglePublishAssignment?.(asg.id)}
                            >
                              {asg.is_published ? 'Move to draft' : 'Publish now'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => onToggleArchiveAssignment?.(asg.id)}
                            >
                              {asg.is_archived ? 'Restore' : 'Archive'}
                            </button>
                            <span
                              className="font-mono"
                              style={{ marginLeft: 'auto', fontSize: '11px', color: 'var(--color-text-muted)' }}
                            >
                              Due {asg.due_at?.slice(0, 10)} · {formatMinutesAsDuration(asg.estimated_effort_minutes || 120)} est.
                            </span>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )
      )}

      {/* INVITE CODES TAB */}
      {tab === 'codes' && (
        <div className="portal-split">
          <form className="portal-card portal-form-stack" onSubmit={handleGenerateCode}>
            <div>
              <p className="eyebrow">Student onboarding</p>
              <h3>Generate Join Code</h3>
            </div>
            <p className="portal-card-desc">
              Students entering this code during sign-up automatically appear in your Subject Slot submission trackers.
            </p>
            <label className="field-label">
              Department / Prefix (2–4 letters)
              <input
                className="field-input font-mono"
                value={codePrefix}
                maxLength={4}
                onChange={(e) => setCodePrefix(e.target.value.toUpperCase())}
                placeholder="e.g., CSE"
              />
            </label>
            <label className="field-label">
              Batch / Cohort Label
              <input
                className="field-input"
                value={codeLabel}
                onChange={(e) => setCodeLabel(e.target.value)}
                placeholder="e.g., Semester V — Section A"
              />
            </label>
            <button type="submit" className="btn btn-primary">
              <Icon name="plus" size={14} />
              Generate new code
            </button>
          </form>

          <div className="portal-card">
            <div>
              <p className="eyebrow">Issued codes</p>
              <h3>Active &amp; Revoked Codes</h3>
            </div>
            {inviteCodes.length === 0 ? (
              <p className="portal-card-desc">No invite codes generated yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {inviteCodes.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '12px 14px',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-small)',
                      borderLeft: `3.5px solid ${item.active ? 'var(--color-success)' : 'var(--color-text-muted)'}`,
                      background: 'var(--color-surface-inset)',
                    }}
                  >
                    <div>
                      <strong className="font-mono" style={{ fontSize: '16px', letterSpacing: '0.08em', display: 'block' }}>
                        {item.code}
                      </strong>
                      <span style={{ fontSize: '11.5px', color: 'var(--color-text-muted)' }}>
                        {item.label} · {item.usedCount || 0} joined
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleCopyCode(item)}
                      >
                        {copiedId === item.id ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onToggleInviteCode?.(item.id)}
                      >
                        {item.active ? 'Revoke' : 'Reactivate'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ANNOUNCEMENTS TAB */}
      {tab === 'announcements' && (
        <div className="portal-split">
          <form className="portal-card portal-form-stack" onSubmit={submitAnnouncement}>
            <div>
              <p className="eyebrow">Broadcast notice</p>
              <h3>Post Announcement</h3>
            </div>
            <label className="field-label">
              Subject Slot (optional)
              <select
                className="field-select"
                value={annForm.subject_id}
                onChange={(e) => setAnnForm((p) => ({ ...p, subject_id: e.target.value }))}
              >
                <option value="">General Notice</option>
                {portalData.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              Headline
              <input
                className="field-input"
                value={annForm.title}
                onChange={(e) => setAnnForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Notice title"
                required
              />
            </label>
            <label className="field-label">
              Message
              <textarea
                className="field-textarea"
                value={annForm.body}
                onChange={(e) => setAnnForm((p) => ({ ...p, body: e.target.value }))}
                placeholder="Announcement details…"
                required
              />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
              <input
                type="checkbox"
                checked={annForm.pinned}
                onChange={(e) => setAnnForm((p) => ({ ...p, pinned: e.target.checked }))}
              />
              Pin announcement
            </label>
            <button type="submit" className="btn btn-primary">
              <Icon name="megaphone" size={14} />
              Publish announcement
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {portalData.announcements.length === 0 ? (
              <div className="portal-card">
                <p className="portal-card-desc">No announcements published yet.</p>
              </div>
            ) : (
              portalData.announcements.map((ann) => (
                <article
                  key={ann.id}
                  className={`portal-ann-card folio-card ${ann.pinned ? 'is-pinned' : ''}`}
                >
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span className="subject-card-code">{ann.subjectCode}</span>
                    {ann.pinned && <span className="badge badge-warning">Pinned</span>}
                  </div>
                  <h3>{ann.title}</h3>
                  <p>{ann.body}</p>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* ANALYTICS TAB */}
      {tab === 'analytics' && (
        <div className="portal-card">
          <div>
            <p className="eyebrow">Cohort submission rate</p>
            <h3>Submission Completion by Subject Slot</h3>
          </div>
          {metrics.bySubject.length === 0 ? (
            <p className="portal-card-desc">
              Create subject slots and publish work to view cohort completion bars.
            </p>
          ) : (
            <div className="admin-bar-list">
              {metrics.bySubject.map(({ subj, publishedCount, received, expected, rate }) => (
                <div key={subj.id}>
                  <div className="admin-bar-head">
                    <span>
                      <code className="font-mono">{subj.code}</code> {subj.name} ({publishedCount} work{publishedCount === 1 ? '' : 's'})
                    </span>
                    <strong className="font-mono">
                      {expected > 0 ? `${received}/${expected} (${rate}%)` : '0 students'}
                    </strong>
                  </div>
                  <div className="admin-bar-track">
                    <div
                      className={`admin-bar-fill ${rate < 50 ? 'is-ochre' : ''}`}
                      style={{ width: `${rate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: ADD SUBJECT SLOT */}
      {addSubjectOpen && (
        <div
          className="overlay-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddSubjectOpen(false)
          }}
        >
          <form className="admin-modal folio-card" onSubmit={submitNewSubject}>
            <div className="drawer-header">
              <div>
                <p className="eyebrow">Curriculum slot</p>
                <h2>New Subject Slot</h2>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setAddSubjectOpen(false)}
                aria-label="Close"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
            <div className="drawer-body portal-form-stack">
              <label className="field-label">
                Subject Name *
                <input
                  className="field-input"
                  value={subjForm.name}
                  onChange={(e) => setSubjForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g., Data Structures & Algorithms"
                  required
                  autoFocus
                />
              </label>
              <div className="portal-form-row">
                <label className="field-label">
                  Subject Code *
                  <input
                    className="field-input font-mono"
                    value={subjForm.code}
                    onChange={(e) => setSubjForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                    placeholder="e.g., CS-301"
                    required
                  />
                </label>
                <label className="field-label">
                  Credits
                  <input
                    type="number"
                    min="1"
                    max="6"
                    className="field-input font-mono"
                    value={subjForm.credits}
                    onChange={(e) => setSubjForm((p) => ({ ...p, credits: e.target.value }))}
                  />
                </label>
              </div>
              <label className="field-label">
                Faculty / Instructor
                <input
                  className="field-input"
                  value={subjForm.instructor}
                  onChange={(e) => setSubjForm((p) => ({ ...p, instructor: e.target.value }))}
                  placeholder={currentAccount?.fullName || 'Instructor name'}
                />
              </label>
            </div>
            <div className="drawer-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setAddSubjectOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Create subject slot
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DRAWER: PUBLISH WORK IN SUBJECT SLOT */}
      {publishModalOpen && (
        <div
          className="drawer-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPublishModalOpen(false)
          }}
        >
          <form className="drawer-panel" onSubmit={submitNewAssignment}>
            <div className="drawer-header">
              <div>
                <p className="eyebrow">Publish coursework</p>
                <h2>Publish Work to Subject Slot</h2>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setPublishModalOpen(false)}
                aria-label="Close"
              >
                <Icon name="close" size={16} />
              </button>
            </div>

            <div className="drawer-body portal-form-stack">
              {asgError && (
                <div className="auth-error-box" role="alert" style={{ marginBottom: 0 }}>
                  <Icon name="alert" size={14} />
                  <span>{asgError}</span>
                </div>
              )}

              <label className="field-label">
                Subject Slot *
                <select
                  className="field-select"
                  value={asgForm.subject_id}
                  onChange={(e) => setAsgForm((p) => ({ ...p, subject_id: e.target.value }))}
                  required
                >
                  {portalData.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-label">
                Work Title *
                <input
                  className="field-input"
                  value={asgForm.title}
                  onChange={(e) => setAsgForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Lab 04 — Binary Search Trees"
                  required
                  autoFocus
                />
              </label>

              <div className="portal-form-row">
                <label className="field-label">
                  Type
                  <select
                    className="field-select"
                    value={asgForm.type}
                    onChange={(e) => setAsgForm((p) => ({ ...p, type: e.target.value }))}
                  >
                    <option value="Assignment">Assignment</option>
                    <option value="Lab">Lab</option>
                    <option value="Project">Project</option>
                    <option value="Test">Test</option>
                  </select>
                </label>

                <label className="field-label">
                  Due Date *
                  <DatePicker
                    value={asgForm.dueDate}
                    onChange={(val) => {
                      setAsgForm((p) => ({ ...p, dueDate: val }))
                      setAsgError('')
                    }}
                    placeholder="Choose due date"
                    required
                  />
                </label>
              </div>

              <div className="portal-form-row">
                <label className="field-label">
                  Est. Effort (hrs)
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    className="field-input font-mono"
                    value={asgForm.estimatedHours}
                    onChange={(e) => setAsgForm((p) => ({ ...p, estimatedHours: e.target.value }))}
                  />
                </label>
                <label className="field-label">
                  Max Score
                  <input
                    type="number"
                    min="1"
                    className="field-input font-mono"
                    value={asgForm.max_score}
                    onChange={(e) => setAsgForm((p) => ({ ...p, max_score: e.target.value }))}
                  />
                </label>
              </div>

              <label className="field-label">
                Short Summary
                <input
                  className="field-input"
                  value={asgForm.description}
                  onChange={(e) => setAsgForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="One-line overview shown on student cards"
                />
              </label>

              <label className="field-label">
                Detailed Instructions &amp; Rubric
                <textarea
                  className="field-textarea"
                  value={asgForm.instructions}
                  onChange={(e) => setAsgForm((p) => ({ ...p, instructions: e.target.value }))}
                  placeholder="Submission format, grading criteria, references…"
                />
              </label>

              <label className="auth-upload-box">
                <Icon name="paperclip" size={15} />
                <span>
                  {asgForm.attachment_name
                    ? `Attached brief: ${asgForm.attachment_name}`
                    : 'Attach reference PDF / starter file (optional)'}
                </span>
                <input
                  type="file"
                  className="sr-only"
                  onChange={(e) =>
                    setAsgForm((p) => ({ ...p, attachment_name: e.target.files?.[0]?.name || '' }))
                  }
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 500 }}>
                <input
                  type="checkbox"
                  checked={asgForm.is_published}
                  onChange={(e) => setAsgForm((p) => ({ ...p, is_published: e.target.checked }))}
                />
                Publish immediately &amp; notify students
              </label>
            </div>

            <div className="drawer-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setPublishModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                <Icon name="upload" size={14} />
                Publish work
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DRAWER: WHO SUBMITTED VS WHO DIDN'T */}
      {trackedAssignment && (() => {
        const stats = getAssignmentStats(trackedAssignment.id)
        return (
          <div
            className="drawer-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setTrackingAssignmentId(null)
            }}
          >
            <div className="drawer-panel drawer-panel-wide">
              <div className="drawer-header">
                <div>
                  <p className="eyebrow">
                    {trackedAssignment.subjects?.code} · Submission Tracker
                  </p>
                  <h2>{trackedAssignment.title}</h2>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => setTrackingAssignmentId(null)}
                  aria-label="Close submission tracker"
                >
                  <Icon name="close" size={16} />
                </button>
              </div>

              <div className="drawer-body">
                <div className="tracker-summary-row">
                  <div className="tracker-kpi">
                    <span>Total Students</span>
                    <strong className="font-mono">{students.length}</strong>
                  </div>
                  <div className="tracker-kpi is-ok">
                    <span>Submitted</span>
                    <strong className="font-mono">{stats.submittedCount}</strong>
                  </div>
                  <div className="tracker-kpi is-miss">
                    <span>Not Submitted</span>
                    <strong className="font-mono">{stats.missingCount}</strong>
                  </div>
                  <div className="tracker-kpi">
                    <span>Graded</span>
                    <strong className="font-mono">{stats.gradedCount}</strong>
                  </div>
                </div>

                <div className="tracker-controls">
                  <div className="tracker-pills" role="group" aria-label="Filter submission status">
                    {[
                      ['all', `All (${students.length})`],
                      ['submitted', `Submitted (${stats.submittedCount})`],
                      ['pending', `Not Submitted (${stats.missingCount})`],
                      ['graded', `Graded (${stats.gradedCount})`],
                    ].map(([id, lbl]) => (
                      <button
                        key={id}
                        type="button"
                        className={trackerFilter === id ? 'is-active' : ''}
                        onClick={() => setTrackerFilter(id)}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <input
                    type="search"
                    className="field-input"
                    placeholder="Filter by student name or USN…"
                    value={trackerSearch}
                    onChange={(e) => setTrackerSearch(e.target.value)}
                  />
                </div>

                {trackerRows.length === 0 ? (
                  <div className="panel-empty-box">
                    <p>
                      {students.length === 0
                        ? 'No students have joined via invite code yet. Share an active code from the Invite Codes tab.'
                        : 'No students match this filter.'}
                    </p>
                  </div>
                ) : (
                  <div className="tracker-student-list">
                    {trackerRows.map((row) => (
                      <article
                        key={row.key}
                        className={`tracker-student-row is-${row.state}`}
                      >
                        <div className="tracker-student-info">
                          <div className="tracker-student-head">
                            <strong>{row.name}</strong>
                            <code className="font-mono">{row.usn}</code>
                          </div>
                          {row.email && <span className="tracker-email">{row.email}</span>}
                          {row.submission && (
                            <div className="tracker-sub-meta">
                              <span className="portal-file-chip" style={{ padding: '3px 7px', fontSize: '11.5px' }}>
                                <Icon name="paperclip" size={11} />
                                {row.submission.document_name}
                              </span>
                              <span className="font-mono" style={{ fontSize: '10.5px', color: 'var(--color-text-muted)' }}>
                                {new Date(row.submission.submitted_at).toLocaleDateString()}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="tracker-student-right">
                          {row.state === 'pending' ? (
                            <span className="badge badge-danger">Not Submitted</span>
                          ) : row.state === 'graded' ? (
                            <span className="badge badge-success font-mono">
                              Graded · {row.submission.feedback.score}/{trackedAssignment.max_score}
                            </span>
                          ) : (
                            <span className="badge badge-info">
                              {row.submission.status === 'resubmitted' ? 'Resubmitted' : 'Submitted'}
                            </span>
                          )}

                          {row.submission && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => openGrading(row.submission)}
                            >
                              {row.state === 'graded' ? 'Edit grade' : 'Grade'}
                            </button>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      })()}

      {/* GRADING MODAL */}
      {reviewSub && (
        <div
          className="overlay-backdrop"
          style={{ zIndex: 90 }}
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewSub(null)
          }}
        >
          <form className="admin-modal folio-card" onSubmit={saveGrade}>
            <div className="drawer-header">
              <div>
                <p className="eyebrow">Grade &amp; feedback</p>
                <h2>{reviewSub.student_name}</h2>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setReviewSub(null)}
                aria-label="Close grading dialog"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
            <div className="drawer-body portal-form-stack">
              <div className="portal-detail-section" style={{ marginBottom: 0 }}>
                <h4>Submitted Document</h4>
                <div className="portal-file-chip">
                  <Icon name="paperclip" size={13} />
                  {reviewSub.document_name}
                </div>
                {reviewSub.notes && <p style={{ marginTop: '8px' }}>{reviewSub.notes}</p>}
              </div>

              <label className="field-label">
                Score (out of{' '}
                {portalData.assignments.find((a) => a.id === reviewSub.assignment_id)?.max_score || 100})
                <input
                  type="number"
                  min="0"
                  max={
                    portalData.assignments.find((a) => a.id === reviewSub.assignment_id)
                      ?.max_score || 100
                  }
                  className="field-input font-mono"
                  value={gradeScore}
                  onChange={(e) => setGradeScore(e.target.value)}
                  required
                  autoFocus
                />
              </label>

              <label className="field-label">
                Feedback
                <textarea
                  className="field-textarea"
                  value={gradeText}
                  onChange={(e) => setGradeText(e.target.value)}
                  placeholder="Write grading feedback…"
                  required
                />
              </label>
            </div>
            <div className="drawer-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setReviewSub(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Publish grade
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
