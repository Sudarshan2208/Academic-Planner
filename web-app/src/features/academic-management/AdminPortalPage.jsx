import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import {
  createAnnouncement,
  createAssignment,
  createDepartment,
  createSubject,
  deleteAnnouncement,
  deleteAssignment,
  deleteDepartment,
  deleteSubject,
  downloadAssignmentAttachment,
  downloadSubmissionFile,
  enrollStudentInSubject,
  fetchAnnouncements,
  fetchAssignments,
  fetchDepartments,
  fetchStudents,
  fetchSubjectEnrollments,
  fetchSubjects,
  fetchSubmissionsForAdmin,
  removeStudentEnrollment,
  saveSubmissionFeedback,
  toggleArchiveAssignment,
  togglePublishAssignment,
  updateAnnouncement,
  updateAssignment,
  updateDepartment,
  updateSubject,
  uploadAssignmentAttachment,
} from '../../services/academicService'
import './academicPortal.css'

const TABS = [
  'Departments',
  'Subjects',
  'Enrollments',
  'Assignments',
  'Submissions',
  'Announcements',
]

export function AdminPortalPage() {
  const { user, isAdmin } = useAuth()
  const [activeTab, setActiveTab] = useState('Departments')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [departments, setDepartments] = useState([])
  const [subjects, setSubjects] = useState([])
  const [assignments, setAssignments] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [students, setStudents] = useState([])
  const [enrollments, setEnrollments] = useState([])

  // Enrollment form
  const [enrollSubjectId, setEnrollSubjectId] = useState('')
  const [enrollStudentId, setEnrollStudentId] = useState('')
  const [studentSearch, setStudentSearch] = useState('')

  // Department form
  const [deptEditId, setDeptEditId] = useState(null)
  const [deptName, setDeptName] = useState('')
  const [deptCode, setDeptCode] = useState('')

  // Subject form
  const [subjEditId, setSubjEditId] = useState(null)
  const [subjDeptId, setSubjDeptId] = useState('')
  const [subjName, setSubjName] = useState('')
  const [subjCode, setSubjCode] = useState('')

  // Assignment form
  const [assignEditId, setAssignEditId] = useState(null)
  const [assignSubjectId, setAssignSubjectId] = useState('')
  const [assignTitle, setAssignTitle] = useState('')
  const [assignDesc, setAssignDesc] = useState('')
  const [assignInstructions, setAssignInstructions] = useState('')
  const [assignEffort, setAssignEffort] = useState('60')
  const [assignDueAt, setAssignDueAt] = useState('')
  const [assignMaxScore, setAssignMaxScore] = useState('100')
  const [assignPublished, setAssignPublished] = useState(false)
  const [assignFile, setAssignFile] = useState(null)

  // Feedback form
  const [gradingSubId, setGradingSubId] = useState(null)
  const [gradeScore, setGradeScore] = useState('')
  const [gradeFeedback, setGradeFeedback] = useState('')

  // Announcement form
  const [annEditId, setAnnEditId] = useState(null)
  const [annTitle, setAnnTitle] = useState('')
  const [annBody, setAnnBody] = useState('')
  const [annDeptId, setAnnDeptId] = useState('')

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [depts, subjs, assigns, subs, anns, studs, enrs] = await Promise.all([
        fetchDepartments(),
        fetchSubjects(),
        fetchAssignments(),
        fetchSubmissionsForAdmin(),
        fetchAnnouncements(),
        fetchStudents(),
        fetchSubjectEnrollments(),
      ])
      setDepartments(depts)
      setSubjects(subjs)
      setAssignments(assigns)
      setSubmissions(subs)
      setAnnouncements(anns)
      setStudents(studs)
      setEnrollments(enrs)
    } catch (err) {
      setError(err.message || 'Failed to load academic data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isAdmin) {
      loadAll()
    }
  }, [isAdmin, loadAll])

  if (!isAdmin) {
    return (
      <div className="portal-card">
        <p className="portal-banner portal-banner-error">
          Access denied. Admin privileges are required.
        </p>
      </div>
    )
  }

  function clearMessages() {
    setError('')
    setSuccess('')
  }

  // ---- Departments ----
  async function handleDeptSubmit(e) {
    e.preventDefault()
    clearMessages()
    if (!deptName.trim() || !deptCode.trim()) {
      setError('Department name and code are required.')
      return
    }
    setBusy(true)
    try {
      if (deptEditId) {
        const updated = await updateDepartment(deptEditId, {
          name: deptName,
          code: deptCode,
        })
        setDepartments((prev) =>
          prev.map((d) => (d.id === deptEditId ? updated : d))
        )
        setSuccess('Department updated.')
      } else {
        const created = await createDepartment({
          name: deptName,
          code: deptCode,
        })
        setDepartments((prev) => [...prev, created])
        setSuccess('Department created.')
      }
      setDeptEditId(null)
      setDeptName('')
      setDeptCode('')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleDeptDelete(id) {
    clearMessages()
    setBusy(true)
    try {
      await deleteDepartment(id)
      setDepartments((prev) => prev.filter((d) => d.id !== id))
      setSuccess('Department deleted.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // ---- Subjects ----
  async function handleSubjectSubmit(e) {
    e.preventDefault()
    clearMessages()
    if (!subjDeptId || !subjName.trim() || !subjCode.trim()) {
      setError('Department, subject name, and code are required.')
      return
    }
    setBusy(true)
    try {
      if (subjEditId) {
        const updated = await updateSubject(subjEditId, {
          department_id: subjDeptId,
          name: subjName,
          code: subjCode,
        })
        setSubjects((prev) =>
          prev.map((s) => (s.id === subjEditId ? updated : s))
        )
        setSuccess('Subject updated.')
      } else {
        const created = await createSubject({
          department_id: subjDeptId,
          name: subjName,
          code: subjCode,
        })
        setSubjects((prev) => [...prev, created])
        setSuccess('Subject created.')
      }
      setSubjEditId(null)
      setSubjDeptId('')
      setSubjName('')
      setSubjCode('')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleSubjectDelete(id) {
    clearMessages()
    setBusy(true)
    try {
      await deleteSubject(id)
      setSubjects((prev) => prev.filter((s) => s.id !== id))
      setSuccess('Subject deleted.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // ---- Assignments ----
  async function handleAssignmentSubmit(e) {
    e.preventDefault()
    clearMessages()
    if (!assignSubjectId || !assignTitle.trim() || !assignDueAt) {
      setError('Subject, title, and deadline are required.')
      return
    }
    const dueDate = new Date(assignDueAt)
    if (Number.isNaN(dueDate.getTime()) || dueDate <= new Date()) {
      setError('Assignment deadline must be in the future.')
      return
    }
    setBusy(true)
    try {
      const isoDue = dueDate.toISOString()
      let attachmentPath
      if (assignFile) {
        attachmentPath = await uploadAssignmentAttachment(assignSubjectId, assignFile)
      }

      if (assignEditId) {
        const updated = await updateAssignment(assignEditId, {
          subject_id: assignSubjectId,
          title: assignTitle,
          description: assignDesc,
          instructions: assignInstructions,
          estimated_effort_minutes: assignEffort,
          due_at: isoDue,
          max_score: assignMaxScore,
          is_published: assignPublished,
          attachment_path: attachmentPath,
        })
        setAssignments((prev) =>
          prev.map((a) => (a.id === assignEditId ? updated : a))
        )
        setSuccess('Assignment updated.')
      } else {
        const created = await createAssignment({
          subject_id: assignSubjectId,
          title: assignTitle,
          description: assignDesc,
          instructions: assignInstructions,
          estimated_effort_minutes: assignEffort,
          due_at: isoDue,
          max_score: assignMaxScore,
          is_published: assignPublished,
          attachment_path: attachmentPath || null,
          created_by: user.id,
        })
        setAssignments((prev) => [...prev, created])
        setSuccess('Assignment created.')
      }
      setAssignEditId(null)
      setAssignSubjectId('')
      setAssignTitle('')
      setAssignDesc('')
      setAssignInstructions('')
      setAssignEffort('60')
      setAssignDueAt('')
      setAssignMaxScore('100')
      setAssignPublished(false)
      setAssignFile(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleToggleArchive(assignment) {
    clearMessages()
    setBusy(true)
    try {
      const updated = await toggleArchiveAssignment(
        assignment.id,
        !assignment.is_archived
      )
      setAssignments((prev) =>
        prev.map((a) => (a.id === assignment.id ? updated : a))
      )
      setSuccess(
        updated.is_archived ? 'Assignment archived.' : 'Assignment restored.'
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleTogglePublish(assignment) {
    clearMessages()
    setBusy(true)
    try {
      const updated = await togglePublishAssignment(
        assignment.id,
        !assignment.is_published
      )
      setAssignments((prev) =>
        prev.map((a) => (a.id === assignment.id ? updated : a))
      )
      setSuccess(
        updated.is_published
          ? 'Assignment published.'
          : 'Assignment unpublished (draft).'
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleAssignmentDelete(id) {
    clearMessages()
    setBusy(true)
    try {
      await deleteAssignment(id)
      setAssignments((prev) => prev.filter((a) => a.id !== id))
      setSuccess('Assignment deleted.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // ---- Submissions & Grading ----
  async function handleDownload(documentPath) {
    clearMessages()
    try {
      await downloadSubmissionFile(documentPath)
    } catch (err) {
      setError(err.message || 'Unable to download file.')
    }
  }

  async function handleGradeSubmit(e) {
    e.preventDefault()
    clearMessages()
    if (!gradingSubId || !gradeFeedback.trim()) {
      setError('Feedback text is required.')
      return
    }
    setBusy(true)
    try {
      await saveSubmissionFeedback({
        submissionId: gradingSubId,
        reviewerId: user.id,
        score: gradeScore,
        feedbackText: gradeFeedback,
      })
      await loadAll()
      setGradingSubId(null)
      setGradeScore('')
      setGradeFeedback('')
      setSuccess('Submission graded and feedback saved.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // ---- Announcements ----
  async function handleAnnouncementSubmit(e) {
    e.preventDefault()
    clearMessages()
    if (!annTitle.trim() || !annBody.trim()) {
      setError('Announcement title and body are required.')
      return
    }
    setBusy(true)
    try {
      if (annEditId) {
        const updated = await updateAnnouncement(annEditId, {
          title: annTitle,
          body: annBody,
          department_id: annDeptId || null,
        })
        setAnnouncements((prev) =>
          prev.map((a) => (a.id === annEditId ? updated : a))
        )
        setSuccess('Announcement updated.')
      } else {
        const created = await createAnnouncement({
          title: annTitle,
          body: annBody,
          department_id: annDeptId || null,
          created_by: user.id,
        })
        setAnnouncements((prev) => [created, ...prev])
        setSuccess('Announcement published.')
      }
      setAnnEditId(null)
      setAnnTitle('')
      setAnnBody('')
      setAnnDeptId('')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleAnnouncementDelete(id) {
    clearMessages()
    setBusy(true)
    try {
      await deleteAnnouncement(id)
      setAnnouncements((prev) => prev.filter((a) => a.id !== id))
      setSuccess('Announcement deleted.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // ---- Enrollments ----
  async function handleEnrollSubmit(e) {
    e.preventDefault()
    clearMessages()
    if (!enrollSubjectId || !enrollStudentId) {
      setError('Please select both a subject and a student.')
      return
    }
    setBusy(true)
    try {
      const created = await enrollStudentInSubject({
        subject_id: enrollSubjectId,
        student_id: enrollStudentId,
      })
      setEnrollments((prev) => [created, ...prev])
      setEnrollStudentId('')
      setSuccess('Student enrolled in subject.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleRemoveEnrollment(id) {
    clearMessages()
    setBusy(true)
    try {
      await removeStudentEnrollment(id)
      setEnrollments((prev) => prev.filter((e) => e.id !== id))
      setSuccess('Student removed from subject.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const filteredStudents = students.filter((st) => {
    const q = studentSearch.trim().toLowerCase()
    if (!q) return true
    return (
      (st.full_name || '').toLowerCase().includes(q) ||
      (st.email || '').toLowerCase().includes(q) ||
      (st.student_identifier || '').toLowerCase().includes(q)
    )
  })

  const visibleEnrollments = enrollSubjectId
    ? enrollments.filter((e) => e.subject_id === enrollSubjectId)
    : enrollments

  return (
    <div className="portal-container">
      <div className="portal-header">
        <div>
          <h1 className="portal-title">Admin Academic Management</h1>
          <p className="portal-subtitle">
            Manage departments, subjects, assignments, student submissions, and announcements.
          </p>
        </div>
        <button type="button" className="portal-btn" onClick={loadAll} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="portal-tabs" role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            className={`portal-tab ${activeTab === tab ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab(tab)
              clearMessages()
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {error && <div className="portal-banner portal-banner-error">{error}</div>}
      {success && <div className="portal-banner portal-banner-success">{success}</div>}

      {loading ? (
        <div className="portal-card">Loading academic records...</div>
      ) : (
        <>
          {activeTab === 'Departments' && (
            <div className="portal-grid portal-grid-split">
              <div className="portal-card">
                <h2>{deptEditId ? 'Edit Department' : 'New Department'}</h2>
                <form className="portal-form" onSubmit={handleDeptSubmit}>
                  <div className="portal-field">
                    <label htmlFor="dept-name">Department Name</label>
                    <input
                      id="dept-name"
                      value={deptName}
                      onChange={(e) => setDeptName(e.target.value)}
                      placeholder="Computer Science"
                      required
                    />
                  </div>
                  <div className="portal-field">
                    <label htmlFor="dept-code">Code</label>
                    <input
                      id="dept-code"
                      value={deptCode}
                      onChange={(e) => setDeptCode(e.target.value)}
                      placeholder="CS"
                      required
                    />
                  </div>
                  <div className="portal-actions">
                    <button type="submit" className="portal-btn portal-btn-primary" disabled={busy}>
                      {deptEditId ? 'Update' : 'Create'}
                    </button>
                    {deptEditId && (
                      <button
                        type="button"
                        className="portal-btn"
                        onClick={() => {
                          setDeptEditId(null)
                          setDeptName('')
                          setDeptCode('')
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="portal-card">
                <h2>Departments ({departments.length})</h2>
                {departments.length === 0 ? (
                  <p className="portal-empty">No departments created yet.</p>
                ) : (
                  <div className="portal-list">
                    {departments.map((d) => (
                      <div key={d.id} className="portal-item">
                        <div className="portal-item-top">
                          <div>
                            <div className="portal-item-title">{d.name}</div>
                            <div className="portal-item-meta">Code: {d.code}</div>
                          </div>
                          <div className="portal-actions">
                            <button
                              type="button"
                              className="portal-btn"
                              onClick={() => {
                                setDeptEditId(d.id)
                                setDeptName(d.name)
                                setDeptCode(d.code)
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="portal-btn portal-btn-danger"
                              onClick={() => handleDeptDelete(d.id)}
                              disabled={busy}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'Subjects' && (
            <div className="portal-grid portal-grid-split">
              <div className="portal-card">
                <h2>{subjEditId ? 'Edit Subject' : 'New Subject'}</h2>
                <form className="portal-form" onSubmit={handleSubjectSubmit}>
                  <div className="portal-field">
                    <label htmlFor="subj-dept">Department</label>
                    <select
                      id="subj-dept"
                      value={subjDeptId}
                      onChange={(e) => setSubjDeptId(e.target.value)}
                      required
                    >
                      <option value="">Select department</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="portal-field">
                    <label htmlFor="subj-name">Subject Name</label>
                    <input
                      id="subj-name"
                      value={subjName}
                      onChange={(e) => setSubjName(e.target.value)}
                      placeholder="Data Structures"
                      required
                    />
                  </div>
                  <div className="portal-field">
                    <label htmlFor="subj-code">Code</label>
                    <input
                      id="subj-code"
                      value={subjCode}
                      onChange={(e) => setSubjCode(e.target.value)}
                      placeholder="CS201"
                      required
                    />
                  </div>
                  <div className="portal-actions">
                    <button type="submit" className="portal-btn portal-btn-primary" disabled={busy}>
                      {subjEditId ? 'Update' : 'Create'}
                    </button>
                    {subjEditId && (
                      <button
                        type="button"
                        className="portal-btn"
                        onClick={() => {
                          setSubjEditId(null)
                          setSubjDeptId('')
                          setSubjName('')
                          setSubjCode('')
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="portal-card">
                <h2>Subjects ({subjects.length})</h2>
                {subjects.length === 0 ? (
                  <p className="portal-empty">No subjects created yet.</p>
                ) : (
                  <div className="portal-list">
                    {subjects.map((s) => (
                      <div key={s.id} className="portal-item">
                        <div className="portal-item-top">
                          <div>
                            <div className="portal-item-title">
                              {s.name} ({s.code})
                            </div>
                            <div className="portal-item-meta">
                              Department: {s.departments?.name || '—'}
                            </div>
                          </div>
                          <div className="portal-actions">
                            <button
                              type="button"
                              className="portal-btn"
                              onClick={() => {
                                setSubjEditId(s.id)
                                setSubjDeptId(s.department_id)
                                setSubjName(s.name)
                                setSubjCode(s.code)
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="portal-btn portal-btn-danger"
                              onClick={() => handleSubjectDelete(s.id)}
                              disabled={busy}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'Enrollments' && (
            <div className="portal-grid portal-grid-split">
              <div className="portal-card">
                <h2>Enroll Student</h2>
                <form className="portal-form" onSubmit={handleEnrollSubmit}>
                  <div className="portal-field">
                    <label htmlFor="enroll-subject">Subject</label>
                    <select
                      id="enroll-subject"
                      value={enrollSubjectId}
                      onChange={(e) => setEnrollSubjectId(e.target.value)}
                      required
                    >
                      <option value="">Select subject</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.code} — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="portal-field">
                    <label htmlFor="enroll-search">Search Student</label>
                    <input
                      id="enroll-search"
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Name, email, or ID..."
                    />
                  </div>
                  <div className="portal-field">
                    <label htmlFor="enroll-student">Student</label>
                    <select
                      id="enroll-student"
                      value={enrollStudentId}
                      onChange={(e) => setEnrollStudentId(e.target.value)}
                      required
                    >
                      <option value="">Select student ({filteredStudents.length})</option>
                      {filteredStudents.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.full_name || st.email} ({st.email})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="portal-actions">
                    <button type="submit" className="portal-btn portal-btn-primary" disabled={busy}>
                      Enroll Student
                    </button>
                  </div>
                </form>
              </div>

              <div className="portal-card">
                <h2>
                  Enrolled Students ({visibleEnrollments.length})
                </h2>
                {visibleEnrollments.length === 0 ? (
                  <p className="portal-empty">
                    No enrollments found{enrollSubjectId ? ' for this subject' : ''}.
                  </p>
                ) : (
                  <div className="portal-list">
                    {visibleEnrollments.map((enr) => (
                      <div key={enr.id} className="portal-item">
                        <div className="portal-item-top">
                          <div>
                            <div className="portal-item-title">
                              {enr.profiles?.full_name || enr.profiles?.email || 'Student'}
                            </div>
                            <div className="portal-item-meta">
                              {enr.profiles?.email} | Subject: {enr.subjects?.code} —{' '}
                              {enr.subjects?.name}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="portal-btn portal-btn-danger"
                            onClick={() => handleRemoveEnrollment(enr.id)}
                            disabled={busy}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'Assignments' && (
            <div className="portal-grid portal-grid-split">
              <div className="portal-card">
                <h2>{assignEditId ? 'Edit Assignment' : 'New Assignment'}</h2>
                <form className="portal-form" onSubmit={handleAssignmentSubmit}>
                  <div className="portal-field">
                    <label htmlFor="assign-subj">Subject</label>
                    <select
                      id="assign-subj"
                      value={assignSubjectId}
                      onChange={(e) => setAssignSubjectId(e.target.value)}
                      required
                    >
                      <option value="">Select subject</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.code} — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="portal-field">
                    <label htmlFor="assign-title">Title</label>
                    <input
                      id="assign-title"
                      value={assignTitle}
                      onChange={(e) => setAssignTitle(e.target.value)}
                      placeholder="Assignment 1: Trees"
                      required
                    />
                  </div>
                  <div className="portal-field">
                    <label htmlFor="assign-desc">Description</label>
                    <textarea
                      id="assign-desc"
                      rows={2}
                      value={assignDesc}
                      onChange={(e) => setAssignDesc(e.target.value)}
                      placeholder="Short summary..."
                    />
                  </div>
                  <div className="portal-field">
                    <label htmlFor="assign-instructions">Instructions</label>
                    <textarea
                      id="assign-instructions"
                      rows={3}
                      value={assignInstructions}
                      onChange={(e) => setAssignInstructions(e.target.value)}
                      placeholder="Detailed instructions for students..."
                    />
                  </div>
                  <div className="portal-field">
                    <label htmlFor="assign-effort">Estimated Effort (minutes)</label>
                    <input
                      id="assign-effort"
                      type="number"
                      min="1"
                      value={assignEffort}
                      onChange={(e) => setAssignEffort(e.target.value)}
                    />
                  </div>
                  <div className="portal-field">
                    <label htmlFor="assign-file">Reference Attachment (optional)</label>
                    <input
                      id="assign-file"
                      type="file"
                      onChange={(e) => setAssignFile(e.target.files?.[0] || null)}
                    />
                  </div>
                  <div className="portal-field">
                    <label htmlFor="assign-due">Deadline</label>
                    <input
                      id="assign-due"
                      type="datetime-local"
                      value={assignDueAt}
                      onChange={(e) => setAssignDueAt(e.target.value)}
                      required
                    />
                  </div>
                  <div className="portal-field">
                    <label htmlFor="assign-score">Maximum Score</label>
                    <input
                      id="assign-score"
                      type="number"
                      min="1"
                      step="0.5"
                      value={assignMaxScore}
                      onChange={(e) => setAssignMaxScore(e.target.value)}
                    />
                  </div>
                  <label className="portal-checkbox">
                    <input
                      type="checkbox"
                      checked={assignPublished}
                      onChange={(e) => setAssignPublished(e.target.checked)}
                    />
                    Publish immediately
                  </label>
                  <div className="portal-actions">
                    <button type="submit" className="portal-btn portal-btn-primary" disabled={busy}>
                      {assignEditId ? 'Update' : 'Create'}
                    </button>
                    {assignEditId && (
                      <button
                        type="button"
                        className="portal-btn"
                        onClick={() => {
                          setAssignEditId(null)
                          setAssignSubjectId('')
                          setAssignTitle('')
                          setAssignDesc('')
                          setAssignDueAt('')
                          setAssignMaxScore('100')
                          setAssignPublished(false)
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="portal-card">
                <h2>Assignments ({assignments.length})</h2>
                {assignments.length === 0 ? (
                  <p className="portal-empty">No assignments created yet.</p>
                ) : (
                  <div className="portal-list">
                    {assignments.map((a) => (
                      <div key={a.id} className="portal-item">
                        <div className="portal-item-top">
                          <div>
                            <div className="portal-item-title">{a.title}</div>
                            <div className="portal-item-meta">
                              {a.subjects?.code} — {a.subjects?.name} | Due:{' '}
                              {new Date(a.due_at).toLocaleString()} | Max Score:{' '}
                              {a.max_score ?? '—'}
                            </div>
                          </div>
                          <span
                            className={`portal-badge ${
                              a.is_published
                                ? 'portal-badge-published'
                                : 'portal-badge-draft'
                            }`}
                          >
                            {a.is_published ? 'Published' : 'Draft'}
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
                        {a.estimated_effort_minutes && (
                          <div className="portal-item-meta">
                            <strong>Estimated Effort:</strong> {a.estimated_effort_minutes} min
                          </div>
                        )}
                        <div className="portal-actions">
                          {a.attachment_path && (
                            <button
                              type="button"
                              className="portal-btn"
                              onClick={() => downloadAssignmentAttachment(a.attachment_path)}
                            >
                              Download Attachment
                            </button>
                          )}
                          <button
                            type="button"
                            className="portal-btn"
                            onClick={() => handleTogglePublish(a)}
                            disabled={busy}
                          >
                            {a.is_published ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            className="portal-btn"
                            onClick={() => handleToggleArchive(a)}
                            disabled={busy}
                          >
                            {a.is_archived ? 'Unarchive' : 'Archive'}
                          </button>
                          <button
                            type="button"
                            className="portal-btn"
                            onClick={() => {
                              setAssignEditId(a.id)
                              setAssignSubjectId(a.subject_id)
                              setAssignTitle(a.title)
                              setAssignDesc(a.description || '')
                              setAssignDueAt(
                                new Date(a.due_at).toISOString().slice(0, 16)
                              )
                              setAssignMaxScore(a.max_score ?? '')
                              setAssignPublished(a.is_published)
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="portal-btn portal-btn-danger"
                            onClick={() => handleAssignmentDelete(a.id)}
                            disabled={busy}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'Submissions' && (
            <div className="portal-grid portal-grid-split">
              <div className="portal-card">
                <h2>Review & Grade</h2>
                {!gradingSubId ? (
                  <p className="portal-empty">
                    Select &ldquo;Grade / Feedback&rdquo; on any submission to review it.
                  </p>
                ) : (
                  <form className="portal-form" onSubmit={handleGradeSubmit}>
                    <div className="portal-field">
                      <label htmlFor="grade-score">Score</label>
                      <input
                        id="grade-score"
                        type="number"
                        min="0"
                        step="0.5"
                        value={gradeScore}
                        onChange={(e) => setGradeScore(e.target.value)}
                        placeholder="e.g. 92"
                      />
                    </div>
                    <div className="portal-field">
                      <label htmlFor="grade-feedback">Feedback</label>
                      <textarea
                        id="grade-feedback"
                        rows={4}
                        value={gradeFeedback}
                        onChange={(e) => setGradeFeedback(e.target.value)}
                        placeholder="Constructive feedback for the student..."
                        required
                      />
                    </div>
                    <div className="portal-actions">
                      <button type="submit" className="portal-btn portal-btn-primary" disabled={busy}>
                        Save Feedback
                      </button>
                      <button
                        type="button"
                        className="portal-btn"
                        onClick={() => {
                          setGradingSubId(null)
                          setGradeScore('')
                          setGradeFeedback('')
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="portal-card">
                <h2>Student Submissions ({submissions.length})</h2>
                {submissions.length === 0 ? (
                  <p className="portal-empty">No student submissions yet.</p>
                ) : (
                  <div className="portal-list">
                    {submissions.map((sub) => (
                      <div key={sub.id} className="portal-item">
                        <div className="portal-item-top">
                          <div>
                            <div className="portal-item-title">
                              {sub.assignments?.title || 'Assignment'}
                            </div>
                            <div className="portal-item-meta">
                              Student: {sub.profiles?.full_name || sub.profiles?.email || 'Unknown'} |{' '}
                              Submitted: {new Date(sub.submitted_at).toLocaleString()}
                            </div>
                          </div>
                          <span
                            className={`portal-badge ${
                              sub.status === 'graded' ? 'portal-badge-graded' : ''
                            }`}
                          >
                            {sub.status}
                          </span>
                        </div>
                        {sub.notes && (
                          <div className="portal-item-meta">Notes: {sub.notes}</div>
                        )}
                        {sub.submission_feedback && (
                          <div className="portal-item-meta">
                            <strong>Score:</strong> {sub.submission_feedback.score ?? '—'} /{' '}
                            {sub.assignments?.max_score ?? '—'} —{' '}
                            {sub.submission_feedback.feedback_text}
                          </div>
                        )}
                        <div className="portal-actions">
                          <button
                            type="button"
                            className="portal-btn"
                            onClick={() => handleDownload(sub.document_path)}
                          >
                            Download File
                          </button>
                          <button
                            type="button"
                            className="portal-btn portal-btn-primary"
                            onClick={() => {
                              setGradingSubId(sub.id)
                              setGradeScore(sub.submission_feedback?.score ?? '')
                              setGradeFeedback(
                                sub.submission_feedback?.feedback_text ?? ''
                              )
                            }}
                          >
                            Grade / Feedback
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'Announcements' && (
            <div className="portal-grid portal-grid-split">
              <div className="portal-card">
                <h2>{annEditId ? 'Edit Announcement' : 'New Announcement'}</h2>
                <form className="portal-form" onSubmit={handleAnnouncementSubmit}>
                  <div className="portal-field">
                    <label htmlFor="ann-title">Title</label>
                    <input
                      id="ann-title"
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="Midterm Schedule"
                      required
                    />
                  </div>
                  <div className="portal-field">
                    <label htmlFor="ann-dept">Target Department (optional)</label>
                    <select
                      id="ann-dept"
                      value={annDeptId}
                      onChange={(e) => setAnnDeptId(e.target.value)}
                    >
                      <option value="">All Departments (Global)</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="portal-field">
                    <label htmlFor="ann-body">Message</label>
                    <textarea
                      id="ann-body"
                      rows={4}
                      value={annBody}
                      onChange={(e) => setAnnBody(e.target.value)}
                      placeholder="Announcement details..."
                      required
                    />
                  </div>
                  <div className="portal-actions">
                    <button type="submit" className="portal-btn portal-btn-primary" disabled={busy}>
                      {annEditId ? 'Update' : 'Publish'}
                    </button>
                    {annEditId && (
                      <button
                        type="button"
                        className="portal-btn"
                        onClick={() => {
                          setAnnEditId(null)
                          setAnnTitle('')
                          setAnnBody('')
                          setAnnDeptId('')
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="portal-card">
                <h2>Announcements ({announcements.length})</h2>
                {announcements.length === 0 ? (
                  <p className="portal-empty">No announcements published yet.</p>
                ) : (
                  <div className="portal-list">
                    {announcements.map((ann) => (
                      <div key={ann.id} className="portal-item">
                        <div className="portal-item-top">
                          <div>
                            <div className="portal-item-title">{ann.title}</div>
                            <div className="portal-item-meta">
                              Scope:{' '}
                              {ann.departments
                                ? `${ann.departments.name} (${ann.departments.code})`
                                : 'Global'}{' '}
                              | {new Date(ann.published_at).toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <div className="portal-item-meta">{ann.body}</div>
                        <div className="portal-actions">
                          <button
                            type="button"
                            className="portal-btn"
                            onClick={() => {
                              setAnnEditId(ann.id)
                              setAnnTitle(ann.title)
                              setAnnBody(ann.body)
                              setAnnDeptId(ann.department_id || '')
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="portal-btn portal-btn-danger"
                            onClick={() => handleAnnouncementDelete(ann.id)}
                            disabled={busy}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
