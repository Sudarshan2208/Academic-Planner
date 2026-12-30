import { useState } from 'react'
import './studentProfile.css'

const PROFILE_KEY = 'academic-planner-student-profile'

const emptyProfile = {
  studentName: '',
  collegeName: '',
  course: '',
  semester: 'Semester 1'
}

function loadProfile() {
  try {
    const saved = localStorage.getItem(PROFILE_KEY)

    if (!saved) {
      return { ...emptyProfile }
    }

    const profile = JSON.parse(saved)

    return {
      studentName: profile.studentName || '',
      collegeName: profile.collegeName || '',
      course: profile.course || '',
      semester: profile.semester || 'Semester 1'
    }
  } catch {
    return { ...emptyProfile }
  }
}

export function StudentProfilePage({ onProfileSaved }) {
  const [profile, setProfile] = useState(loadProfile)
  const [message, setMessage] = useState('')

  function handleChange(event) {
    const { name, value } = event.target

    setProfile((previousProfile) => ({
      ...previousProfile,
      [name]: value
    }))

    setMessage('')
  }

  function handleSubmit(event) {
    event.preventDefault()

    const updatedProfile = {
      studentName: profile.studentName.trim(),
      collegeName: profile.collegeName.trim(),
      course: profile.course.trim(),
      semester: profile.semester
    }

    if (
      !updatedProfile.studentName ||
      !updatedProfile.collegeName ||
      !updatedProfile.course
    ) {
      setMessage('Please complete all profile fields.')
      return
    }

    try {
      localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify(updatedProfile)
      )
    } catch {
      setMessage(
        'The browser could not save your profile. Please try again.'
      )
      return
    }

    setProfile(updatedProfile)
    setMessage('Student profile saved successfully.')

    if (onProfileSaved) {
      onProfileSaved(updatedProfile)
    }
  }

  return (
    <section className="student-profile-page">
      <div className="student-profile-heading">
        <span className="student-profile-badge">
          STUDENT WORKSPACE
        </span>

        <h1>Student Profile</h1>

        <p>
          Add your academic details to personalize
          your Academic-Planner workspace.
        </p>
      </div>

      <form
        className="student-profile-form"
        onSubmit={handleSubmit}
      >
        <div className="student-profile-grid">
          <label>
            Student Name
            <input
              name="studentName"
              value={profile.studentName}
              onChange={handleChange}
              placeholder="Enter your name"
              autoComplete="name"
              required
            />
          </label>

          <label>
            College Name
            <input
              name="collegeName"
              value={profile.collegeName}
              onChange={handleChange}
              placeholder="Enter your college name"
              required
            />
          </label>

          <label>
            Course
            <input
              name="course"
              value={profile.course}
              onChange={handleChange}
              placeholder="Example: Computer Science"
              required
            />
          </label>

          <label>
            Semester
            <select
              name="semester"
              value={profile.semester}
              onChange={handleChange}
            >
              <option>Semester 1</option>
              <option>Semester 2</option>
              <option>Semester 3</option>
              <option>Semester 4</option>
              <option>Semester 5</option>
              <option>Semester 6</option>
              <option>Semester 7</option>
              <option>Semester 8</option>
              <option>Other</option>
            </select>
          </label>
        </div>

        <button
          type="submit"
          className="student-profile-save"
        >
          Save Student Profile
        </button>

        {message && (
          <p
            className="student-profile-message"
            role="status"
          >
            {message}
          </p>
        )}
      </form>
    </section>
  )
}