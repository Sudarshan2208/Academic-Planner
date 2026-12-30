import { useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import { ComboSelect } from '../../components/ui/ComboSelect'
import { COURSE_OPTIONS, SEMESTER_OPTIONS } from '../../utils/academicOptions'
import { formatHours } from '../../utils/taskAdapter'
import './studentProfile.css'

const STORAGE_KEY = 'academic-planner-student-profile'

function loadProfile() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) {
      return { studentName: '', collegeName: '', course: '', semester: '', studentId: '', email: '' }
    }
    return {
      studentName: '',
      collegeName: '',
      course: '',
      semester: '',
      studentId: '',
      email: '',
      ...JSON.parse(saved),
    }
  } catch {
    return { studentName: '', collegeName: '', course: '', semester: '', studentId: '', email: '' }
  }
}

export function StudentProfilePage({
  onProfileSaved,
  tasks = [],
  sessions = [],
  goals = [],
}) {
  const [profile, setProfile] = useState(loadProfile)
  const [savedMessage, setSavedMessage] = useState('')

  const completedTasks = tasks.filter((t) => t.status === 'Completed').length
  const completedHours = sessions
    .filter((s) => s.completed)
    .reduce((sum, s) => sum + (Number(s.durationMinutes) || 0) / 60, 0)
  const activeGoals = goals.filter((g) => !g.archived && !g.completed).length

  function handleChange(event) {
    const { name, value } = event.target
    setProfile((prev) => ({ ...prev, [name]: value }))
    setSavedMessage('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
      onProfileSaved?.(profile)
      setSavedMessage('Profile saved locally to this browser.')
    } catch {
      setSavedMessage('Unable to save profile in this browser.')
    }
  }

  const displayName = profile.studentName?.trim() || 'Student Name'

  return (
    <section className="sp-profile-page">
      <header className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">Academic identity</p>
          <h1>Student Profile</h1>
          <p>
            Personalize your greeting, sidebar dossier, and course metadata across the workspace.
          </p>
        </div>
      </header>

      <div className="sp-profile-layout">
        <aside className="sp-dossier folio-card">
          <div className="sp-dossier-top">
            <div className="sp-dossier-avatar">{displayName.charAt(0).toUpperCase()}</div>
            <div>
              <h2>{displayName}</h2>
              <p>{profile.course || 'Program not set'}</p>
              {profile.studentId && <code className="font-mono">{profile.studentId}</code>}
            </div>
          </div>

          <div className="sp-dossier-meta">
            <div>
              <span>College</span>
              <strong>{profile.collegeName || '—'}</strong>
            </div>
            <div>
              <span>Semester</span>
              <strong>{profile.semester || '—'}</strong>
            </div>
            <div>
              <span>Email</span>
              <strong>{profile.email || '—'}</strong>
            </div>
          </div>

          <div className="sp-dossier-stats">
            <div>
              <strong className="font-mono">{completedTasks}</strong>
              <span>Tasks done</span>
            </div>
            <div>
              <strong className="font-mono">{formatHours(completedHours)}</strong>
              <span>Logged study</span>
            </div>
            <div>
              <strong className="font-mono">{activeGoals}</strong>
              <span>Active goals</span>
            </div>
          </div>
        </aside>

        <form className="sp-profile-form folio-card" onSubmit={handleSubmit}>
          <div className="sp-profile-grid">
            <label className="field-label">
              Full Name
              <input
                name="studentName"
                className="field-input"
                value={profile.studentName}
                onChange={handleChange}
                placeholder="Enter full name"
                required
              />
            </label>

            <label className="field-label">
              Student ID / USN
              <input
                name="studentId"
                className="field-input font-mono"
                value={profile.studentId}
                onChange={handleChange}
                placeholder="Enter student ID / USN"
              />
            </label>

            <label className="field-label span-2">
              College / University
              <input
                name="collegeName"
                className="field-input"
                value={profile.collegeName}
                onChange={handleChange}
                placeholder="Enter college or university name"
              />
            </label>

            <label className="field-label">
              Degree / Course (select or type)
              <ComboSelect
                value={profile.course}
                onChange={(val) => {
                  setProfile((prev) => ({ ...prev, course: val }))
                  setSavedMessage('')
                }}
                options={COURSE_OPTIONS}
                placeholder="Select or type degree or program"
              />
            </label>

            <label className="field-label">
              Current Semester (select or type)
              <ComboSelect
                value={profile.semester}
                onChange={(val) => {
                  setProfile((prev) => ({ ...prev, semester: val }))
                  setSavedMessage('')
                }}
                options={SEMESTER_OPTIONS}
                placeholder="Select or type current semester"
              />
            </label>

            <label className="field-label span-2">
              Academic Email
              <input
                name="email"
                type="email"
                className="field-input"
                value={profile.email}
                onChange={handleChange}
                placeholder="student@college.edu"
              />
            </label>
          </div>

          <div className="sp-profile-footer">
            {savedMessage && (
              <span className="badge badge-success">
                <Icon name="check" size={13} />
                {savedMessage}
              </span>
            )}
            <button type="submit" className="btn btn-primary">
              <Icon name="check" size={15} />
              Save profile
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
