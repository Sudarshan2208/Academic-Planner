import { useMemo, useState } from 'react'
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
}) {
  const currentStudentId = currentAccount?.id || 'local-student'
  const [tab, setTab] = useState('assignments')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null)
  const [draftFileName, setDraftFileName] = useState('')
  const [draftNotes, setDraftNotes] = useState('')

  const publishedAssignments = useMemo(
    () =>
      portalData.assignments
        .filter((a) => a.is_published && !a.is_archived)
        .filter((a) => subjectFilter === 'all' || a.subject_id === subjectFilter)
        .sort((a, b) => (a.due_at || '').localeCompare(b.due_at || '')),
    [portalData.assignments, subjectFilter]
  )

  const submissionByAssignment = useMemo(() => {
    const map = {}
    portalData.submissions
      .filter((s) => s.student_id === currentStudentId)
      .forEach((s) => {
        map[s.assignment_id] = s
      })
    return map
  }, [portalData.submissions, currentStudentId])

  const mySubmissions = useMemo(
    () => portalData.submissions.filter((s) => s.student_id === currentStudentId),
    [portalData.submissions, currentStudentId]
  )

  const gradedAvg = useMemo(() => {
    const graded = mySubmissions.filter((s) => s.feedback && typeof s.feedback.score === 'number')
    if (graded.length === 0) return null
    const pctSum = graded.reduce((sum, s) => {
      const asg = portalData.assignments.find((a) => a.id === s.assignment_id)
      return sum + (s.feedback.score / (asg?.max_score || 100)) * 100
    }, 0)
    return Math.round(pctSum / graded.length)
  }, [mySubmissions, portalData.assignments])

  const activeAssignment =
    portalData.assignments.find((a) => a.id === selectedAssignmentId) || null
  const activeSubmission = activeAssignment
    ? submissionByAssignment[activeAssignment.id] || null
    : null

  function openDetail(assignment) {
    setSelectedAssignmentId(assignment.id)
    setDraftFileName('')
    setDraftNotes(submissionByAssignment[assignment.id]?.notes || '')
  }

  function handleSubmission(e) {
    e.preventDefault()
    if (!activeAssignment) return
    const fileLabel =
      draftFileName ||
      activeSubmission?.document_name ||
      `${activeAssignment.subjects?.code || 'WORK'}_Submission.pdf`
    onSubmitAssignment?.({
      assignmentId: activeAssignment.id,
      studentId: currentStudentId,
      documentName: fileLabel,
      notes: draftNotes,
      existingSubmission: activeSubmission,
    })
    setDraftFileName('')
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
      </header>

      <div className="portal-kpi-strip">
        <div className="portal-kpi-cell">
          <span>Subjects</span>
          <strong className="font-mono">{portalData.subjects.length}</strong>
        </div>
        <div className="portal-kpi-cell">
          <span>Published Work</span>
          <strong className="font-mono">
            {portalData.assignments.filter((a) => a.is_published && !a.is_archived).length}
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

      <div className="portal-tabs" role="tablist">
        {[
          ['assignments', 'Published Assignments', publishedAssignments.length],
          ['subjects', 'Subjects', portalData.subjects.length],
          ['submissions', 'Submissions & Grades', mySubmissions.length],
          ['announcements', 'Announcements', portalData.announcements.length],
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

      {tab === 'assignments' && (
        <>
          {portalData.subjects.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <select
                className="field-select"
                style={{ width: 'auto', minWidth: '210px' }}
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                aria-label="Filter assignments by subject"
              >
                <option value="all">All subjects</option>
                {portalData.subjects.map((s) => (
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
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => openDetail(asg)}
                      >
                        {sub ? 'View submission' : 'Inspect & submit'}
                      </button>
                      {!sub && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onOpenScheduler?.(normalizePortalAssignment(asg, null))}
                        >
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
        portalData.subjects.length === 0 ? (
          <div className="portal-card">
            <h3>No subjects listed yet</h3>
            <p className="portal-card-desc">
              Enrolled courses published by your institution administrator will appear here.
            </p>
          </div>
        ) : (
          <div className="portal-grid">
            {portalData.subjects.map((subj) => (
              <article className="portal-card" key={subj.id}>
                <div className="portal-card-head">
                  <div>
                    <span className="subject-card-code">{subj.code}</span>
                    <h3>{subj.name}</h3>
                  </div>
                  <span className="badge badge-primary font-mono">{subj.credits} credits</span>
                </div>
                <p className="portal-card-desc">{subj.instructor}</p>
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
                  const asg = portalData.assignments.find((a) => a.id === sub.assignment_id)
                  return (
                    <tr key={sub.id}>
                      <td><strong>{asg?.title || 'Assignment'}</strong></td>
                      <td>
                        <span className="portal-file-chip" style={{ padding: '4px 8px' }}>
                          <Icon name="paperclip" size={12} />
                          {sub.document_name}
                        </span>
                      </td>
                      <td>{statusBadge(sub)}</td>
                      <td className="font-mono" style={{ fontSize: '12px' }}>
                        {new Date(sub.submitted_at).toLocaleDateString()}
                      </td>
                      <td className="font-mono">
                        {sub.feedback ? `${sub.feedback.score} / ${asg?.max_score || 100}` : 'Pending'}
                      </td>
                      <td>{sub.feedback?.feedback_text || 'Awaiting review'}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'announcements' && (
        portalData.announcements.length === 0 ? (
          <div className="portal-card">
            <h3>No announcements yet</h3>
            <p className="portal-card-desc">
              Updates posted by your faculty administrator will display here.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {portalData.announcements.map((ann) => (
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
            ))}
          </div>
        )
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
                  {activeAssignment.subjects?.code} · {activeAssignment.max_score} pts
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
              </div>
              <form onSubmit={handleSubmission} className="portal-form-stack">
                <label className="portal-file-drop">
                  <Icon name="upload" size={18} />
                  <span>{draftFileName ? `Selected: ${draftFileName}` : 'Attach document to upload'}</span>
                  <input
                    type="file"
                    className="sr-only"
                    onChange={(e) => setDraftFileName(e.target.files?.[0]?.name || '')}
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
                <button type="submit" className="btn btn-primary">
                  {activeSubmission ? 'Resubmit work' : 'Submit work'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
