import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { Icon } from '../../components/ui/Icon'
import { ComboSelect } from '../../components/ui/ComboSelect'
import {
  generateInviteCode,
  loadLocalAccounts,
  loadPortalData,
  normalizeInviteCode,
} from '../../storage/portalStorage'
import {
  COURSE_OPTIONS,
  DEPARTMENT_OPTIONS,
  SEMESTER_OPTIONS,
} from '../../utils/academicOptions'
import './authModal.css'

function deriveNameFromEmail(email = '') {
  const localPart = String(email).split('@')[0] || ''
  if (!localPart) return ''
  return localPart
    .replace(/[._-]+/g, ' ')
    .replace(/\d+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

export function AuthModal({
  open,
  initialMode = 'login',
  initialRole = 'student',
  inviteCodes = [],
  accounts = [],
  onClose,
  onRegisterAdmin,
  onRegisterStudent,
  onLoginSuccess,
  onCreateInviteCode,
}) {
  const [mode, setMode] = useState(initialMode)
  const [role, setRole] = useState(initialRole)
  const [step, setStep] = useState('form') // 'form' | 'admin-code'
  const [error, setError] = useState('')

  // Shared login fields
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  // Admin signup fields
  const [adminForm, setAdminForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    institution: '',
    department: '',
    designation: '',
    documentName: '',
  })
  const [pendingAdminAccount, setPendingAdminAccount] = useState(null)
  const [generatedCodeObj, setGeneratedCodeObj] = useState(null)
  const [codeLabel, setCodeLabel] = useState('')
  const [copied, setCopied] = useState(false)

  // Student signup path: 'admin' (joining under admin) | 'independent'
  const [underAdmin, setUnderAdmin] = useState('yes')
  const [studentForm, setStudentForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    institution: '',
    course: '',
    semester: '',
    studentId: '',
    joinCode: '',
    documentName: '',
  })

  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const derivedStudentName = deriveNameFromEmail(studentForm.email)

  function switchMode(nextMode) {
    setMode(nextMode)
    setStep('form')
    setError('')
  }

  function switchRole(nextRole) {
    setRole(nextRole)
    setStep('form')
    setError('')
  }

  async function handleLoginSubmit(e) {
    e.preventDefault()
    setError('')
    const emailClean = loginEmail.trim().toLowerCase()
    if (!emailClean || !loginPassword) {
      setError('Please enter both your email address and password.')
      return
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: emailClean,
      password: loginPassword,
    })
    if (signInError) {
      setError(signInError.message)
    }
  }

  async function handleAdminSignupSubmit(e) {
    e.preventDefault()
    setError('')
    if (!adminForm.fullName.trim() || !adminForm.email.trim() || !adminForm.institution.trim()) {
      setError('Please complete your name, official email, and institution name.')
      return
    }
    if (adminForm.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (adminForm.password !== adminForm.confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    const emailClean = adminForm.email.trim().toLowerCase()
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: emailClean,
      password: adminForm.password,
      options: {
        data: {
          full_name: adminForm.fullName.trim(),
          role: 'admin',
          institution: adminForm.institution.trim(),
          department: adminForm.department.trim(),
        },
      },
    })
    if (signUpError) {
      setError(signUpError.message)
      return
    }
    if (data?.user && !data?.session) {
      setError('Account created! Please check your email to confirm your address before signing in.')
      return
    }
    const newAccount = {
      id: data?.user?.id || `adm-${Date.now()}`,
      role: 'admin',
      fullName: adminForm.fullName.trim(),
      email: emailClean,
      institution: adminForm.institution.trim(),
      department: adminForm.department.trim(),
      designation: adminForm.designation.trim(),
      documentName: adminForm.documentName,
      createdAt: new Date().toISOString(),
    }
    setPendingAdminAccount(newAccount)
    setStep('admin-code')
  }

  function handleGenerateFirstCode() {
    const prefix = pendingAdminAccount?.department || pendingAdminAccount?.institution || 'AP'
    const code = generateInviteCode(prefix)
    const entry = {
      id: `code-${Date.now()}`,
      code,
      label: codeLabel.trim() || `${pendingAdminAccount?.department || 'General'} Cohort`,
      institution: pendingAdminAccount?.institution || '',
      createdBy: pendingAdminAccount?.fullName || 'Admin',
      createdAt: new Date().toISOString(),
      active: true,
      usedCount: 0,
    }
    onCreateInviteCode?.(entry)
    setGeneratedCodeObj(entry)
    setCopied(false)
  }

  function handleCopyCode() {
    if (!generatedCodeObj?.code) return
    navigator.clipboard?.writeText(generatedCodeObj.code).catch(() => {})
    setCopied(true)
  }

  async function handleStudentSignupSubmit(e) {
    e.preventDefault()
    setError('')
    const emailClean = studentForm.email.trim().toLowerCase()
    if (!emailClean) {
      setError('Please enter your email address.')
      return
    }
    if (studentForm.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (studentForm.password !== studentForm.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (underAdmin === 'yes') {
      if (!studentForm.studentId.trim()) {
        setError('Please enter your USN / Student ID.')
        return
      }
      const normalized = normalizeInviteCode(studentForm.joinCode)
      if (!normalized) {
        setError('Please enter the join code shared by your admin.')
        return
      }
      const freshPortalCodes = loadPortalData().inviteCodes || []
      const mergedCodes = [
        ...inviteCodes,
        ...freshPortalCodes.filter((fc) => !inviteCodes.some((c) => c.id === fc.id)),
      ]
      const matchedCode = mergedCodes.find(
        (c) => normalizeInviteCode(c.code) === normalized && c.active
      )
      if (!matchedCode) {
        setError(
          'Invalid or inactive join code. Double-check the code generated by your admin (make sure both tabs use the same browser URL).'
        )
        return
      }
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: emailClean,
        password: studentForm.password,
        options: {
          data: {
            full_name: derivedStudentName || 'Student',
            role: 'student',
            enrollment_type: 'institution',
            cohort_code: normalized,
            student_identifier: studentForm.studentId.trim().toUpperCase(),
            institution: matchedCode.institution || '',
            course: '',
            semester: '',
          },
        },
      })
      if (signUpError) {
        setError(signUpError.message)
        return
      }
      if (data?.session) {
        const { error: redeemError } = await supabase.rpc('redeem_join_code', {
          p_code: normalized,
        })
        if (redeemError) {
          setError(redeemError.message)
          return
        }
      } else if (data?.user) {
        setError('Account created! Please check your email to confirm your address before signing in.')
      }
      return
    }

    // Independent student (not under an admin)
    if (!studentForm.fullName.trim() || !studentForm.institution.trim()) {
      setError('Please enter your full name and college name.')
      return
    }
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: emailClean,
      password: studentForm.password,
      options: {
        data: {
          full_name: studentForm.fullName.trim(),
          role: 'student',
          enrollment_type: 'independent',
          student_identifier: studentForm.studentId.trim(),
          institution: studentForm.institution.trim(),
          course: studentForm.course.trim(),
          semester: studentForm.semester.trim(),
        },
      },
    })
    if (signUpError) {
      setError(signUpError.message)
      return
    }
    if (data?.user && !data?.session) {
      setError('Account created! Please check your email to confirm your address before signing in.')
    }
  }

  return (
    <div
      className="auth-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="auth-sheet">
        <div className="auth-sheet-header">
          <div>
            <p className="eyebrow">
              {mode === 'login' ? 'Access workspace' : 'Register account'} ·{' '}
              {role === 'admin' ? 'Admin / Faculty' : 'Student'}
            </p>
            <h2 id="auth-modal-title">
              {step === 'admin-code'
                ? 'Generate Student Join Code'
                : mode === 'login'
                  ? 'Sign in to Academic Planner'
                  : role === 'admin'
                    ? 'Create Admin Account'
                    : 'Create Student Account'}
            </h2>
          </div>
          <button
            type="button"
            className="auth-close-btn"
            onClick={onClose}
            aria-label="Close authentication modal"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        {step === 'form' && (
          <>
            <div className="auth-mode-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={mode === 'login' ? 'is-active' : ''}
                onClick={() => switchMode('login')}
              >
                Log in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={mode === 'signup' ? 'is-active' : ''}
                onClick={() => switchMode('signup')}
              >
                Sign up
              </button>
            </div>

            <div className="auth-role-row" role="group" aria-label="Select account role">
              <button
                type="button"
                className={`auth-role-btn ${role === 'student' ? 'is-active' : ''}`}
                onClick={() => switchRole('student')}
              >
                <span className="font-mono">01</span>
                <strong>{mode === 'login' ? 'Login as Student' : 'Sign up as Student'}</strong>
              </button>
              <button
                type="button"
                className={`auth-role-btn ${role === 'admin' ? 'is-active' : ''}`}
                onClick={() => switchRole('admin')}
              >
                <span className="font-mono">02</span>
                <strong>{mode === 'login' ? 'Login as Admin' : 'Sign up as Admin'}</strong>
              </button>
            </div>
          </>
        )}

        <div className="auth-sheet-body">
          {error && (
            <div className="auth-error-box" role="alert">
              <Icon name="alert" size={15} />
              <span>{error}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {step === 'form' && mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="auth-form">
              <label className="field-label">
                {role === 'admin' ? 'Official Email' : 'Student Email'}
                <input
                  type="email"
                  className="field-input"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder={role === 'admin' ? 'faculty@institution.edu' : 'student@institution.edu'}
                  autoComplete="email"
                  required
                />
              </label>

              <label className="field-label">
                Password
                <input
                  type="password"
                  className="field-input"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
              </label>

              <button type="submit" className="btn btn-primary auth-submit-btn">
                {role === 'admin' ? 'Enter Admin Console' : 'Enter Student Workspace'}
                <Icon name="arrowRight" size={14} />
              </button>
            </form>
          )}

          {/* ADMIN SIGN UP FORM */}
          {step === 'form' && mode === 'signup' && role === 'admin' && (
            <form onSubmit={handleAdminSignupSubmit} className="auth-form">
              <div className="auth-grid-2">
                <label className="field-label">
                  Full Name *
                  <input
                    className="field-input"
                    value={adminForm.fullName}
                    onChange={(e) => setAdminForm((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="Enter full name"
                    required
                  />
                </label>
                <label className="field-label">
                  Official Email *
                  <input
                    type="email"
                    className="field-input"
                    value={adminForm.email}
                    onChange={(e) => setAdminForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="name@college.edu"
                    required
                  />
                </label>
              </div>

              <div className="auth-grid-2">
                <label className="field-label">
                  Institution / College *
                  <input
                    className="field-input"
                    value={adminForm.institution}
                    onChange={(e) => setAdminForm((p) => ({ ...p, institution: e.target.value }))}
                    placeholder="Institution name"
                    required
                  />
                </label>
                <label className="field-label">
                  Department (select or type)
                  <ComboSelect
                    value={adminForm.department}
                    onChange={(val) => setAdminForm((p) => ({ ...p, department: val }))}
                    options={DEPARTMENT_OPTIONS}
                    placeholder="Select or type department"
                  />
                </label>
              </div>

              <label className="field-label">
                Designation / Role Title
                <input
                  className="field-input"
                  value={adminForm.designation}
                  onChange={(e) => setAdminForm((p) => ({ ...p, designation: e.target.value }))}
                  placeholder="e.g., Assistant Professor, HOD, Coordinator"
                />
              </label>

              <div className="auth-grid-2">
                <label className="field-label">
                  Password *
                  <input
                    type="password"
                    className="field-input"
                    value={adminForm.password}
                    onChange={(e) => setAdminForm((p) => ({ ...p, password: e.target.value }))}
                    placeholder="Minimum 6 characters"
                    required
                  />
                </label>
                <label className="field-label">
                  Confirm Password *
                  <input
                    type="password"
                    className="field-input"
                    value={adminForm.confirmPassword}
                    onChange={(e) => setAdminForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                    placeholder="Repeat password"
                    required
                  />
                </label>
              </div>

              <label className="auth-upload-box">
                <Icon name="upload" size={16} />
                <span>
                  {adminForm.documentName
                    ? `Attached: ${adminForm.documentName}`
                    : 'Upload personal photo or institutional ID (optional)'}
                </span>
                <input
                  type="file"
                  className="sr-only"
                  accept="image/*,.pdf"
                  onChange={(e) =>
                    setAdminForm((p) => ({
                      ...p,
                      documentName: e.target.files?.[0]?.name || '',
                    }))
                  }
                />
              </label>

              <button type="submit" className="btn btn-primary auth-submit-btn">
                Create account &amp; generate join code
                <Icon name="arrowRight" size={14} />
              </button>
            </form>
          )}

          {/* ADMIN POST-SIGNUP: GENERATE INVITE CODE */}
          {step === 'admin-code' && (
            <div className="auth-form">
              <p className="auth-step-copy">
                Your admin profile is ready. Generate a join code below to share with students so they can enroll into your institution.
              </p>

              <label className="field-label">
                Cohort / Batch Label
                <input
                  className="field-input"
                  value={codeLabel}
                  onChange={(e) => setCodeLabel(e.target.value)}
                  placeholder="e.g., Semester V — Section A"
                />
              </label>

              {!generatedCodeObj ? (
                <button
                  type="button"
                  className="btn btn-primary auth-submit-btn"
                  onClick={handleGenerateFirstCode}
                >
                  Generate Invite Code
                </button>
              ) : (
                <div className="auth-code-display">
                  <span className="eyebrow">Active student join code</span>
                  <strong className="font-mono">{generatedCodeObj.code}</strong>
                  <p>{generatedCodeObj.label}</p>
                  <div className="auth-code-actions">
                    <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyCode}>
                      {copied ? 'Copied' : 'Copy code'}
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={handleGenerateFirstCode}>
                      Generate another
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                className="btn btn-ochre auth-submit-btn"
                onClick={() => onLoginSuccess?.(pendingAdminAccount)}
              >
                Continue to Admin Console
                <Icon name="arrowRight" size={14} />
              </button>
            </div>
          )}

          {/* STUDENT SIGN UP — SINGLE PAGE, CONDITIONAL ON ADMIN QUESTION */}
          {step === 'form' && mode === 'signup' && role === 'student' && (
            <form onSubmit={handleStudentSignupSubmit} className="auth-form">
              <div className="auth-question-box" role="radiogroup" aria-label="Are you signing up under an admin?">
                <span className="auth-question-label">Are you signing up under an admin?</span>
                <div className="auth-question-options">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={underAdmin === 'yes'}
                    className={underAdmin === 'yes' ? 'is-active' : ''}
                    onClick={() => {
                      setUnderAdmin('yes')
                      setError('')
                    }}
                  >
                    Yes, I have a join code
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={underAdmin === 'no'}
                    className={underAdmin === 'no' ? 'is-active' : ''}
                    onClick={() => {
                      setUnderAdmin('no')
                      setError('')
                    }}
                  >
                    No, independent student
                  </button>
                </div>
              </div>

              {underAdmin === 'yes' ? (
                <>
                  <div className="auth-grid-2">
                    <label className="field-label">
                      USN / Student ID *
                      <input
                        className="field-input font-mono"
                        value={studentForm.studentId}
                        onChange={(e) =>
                          setStudentForm((p) => ({ ...p, studentId: e.target.value.toUpperCase() }))
                        }
                        placeholder="Enter USN"
                        required
                      />
                    </label>
                    <label className="field-label">
                      Admin Join Code *
                      <input
                        className="field-input font-mono"
                        value={studentForm.joinCode}
                        onChange={(e) =>
                          setStudentForm((p) => ({ ...p, joinCode: e.target.value.toUpperCase() }))
                        }
                        placeholder="AP-XXXX-XXXX"
                        required
                      />
                    </label>
                  </div>

                  <label className="field-label">
                    Email Address *
                    <input
                      type="email"
                      className="field-input"
                      value={studentForm.email}
                      onChange={(e) => setStudentForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="student@college.edu"
                      autoComplete="email"
                      required
                    />
                  </label>
                  {derivedStudentName && (
                    <p className="auth-derived-hint">
                      Account display name from email: <strong>{derivedStudentName}</strong>
                    </p>
                  )}

                  <div className="auth-grid-2">
                    <label className="field-label">
                      Password *
                      <input
                        type="password"
                        className="field-input"
                        value={studentForm.password}
                        onChange={(e) => setStudentForm((p) => ({ ...p, password: e.target.value }))}
                        placeholder="Minimum 6 characters"
                        required
                      />
                    </label>
                    <label className="field-label">
                      Confirm Password *
                      <input
                        type="password"
                        className="field-input"
                        value={studentForm.confirmPassword}
                        onChange={(e) =>
                          setStudentForm((p) => ({ ...p, confirmPassword: e.target.value }))
                        }
                        placeholder="Repeat password"
                        required
                      />
                    </label>
                  </div>

                  <button type="submit" className="btn btn-primary auth-submit-btn">
                    Verify Join Code &amp; Create Account
                    <Icon name="arrowRight" size={14} />
                  </button>
                </>
              ) : (
                <>
                  <div className="auth-grid-2">
                    <label className="field-label">
                      Full Name *
                      <input
                        className="field-input"
                        value={studentForm.fullName}
                        onChange={(e) =>
                          setStudentForm((p) => ({ ...p, fullName: e.target.value }))
                        }
                        placeholder="Enter full name"
                        required
                      />
                    </label>
                    <label className="field-label">
                      Email Address *
                      <input
                        type="email"
                        className="field-input"
                        value={studentForm.email}
                        onChange={(e) => setStudentForm((p) => ({ ...p, email: e.target.value }))}
                        placeholder="student@college.edu"
                        required
                      />
                    </label>
                  </div>

                  <label className="field-label">
                    College / Institution *
                    <input
                      className="field-input"
                      value={studentForm.institution}
                      onChange={(e) =>
                        setStudentForm((p) => ({ ...p, institution: e.target.value }))
                      }
                      placeholder="Institution name"
                      required
                    />
                  </label>

                  <div className="auth-grid-2">
                    <label className="field-label">
                      Course (select or type)
                      <ComboSelect
                        value={studentForm.course}
                        onChange={(val) => setStudentForm((p) => ({ ...p, course: val }))}
                        options={COURSE_OPTIONS}
                        placeholder="Select or type course"
                      />
                    </label>
                    <label className="field-label">
                      Semester (select or type)
                      <ComboSelect
                        value={studentForm.semester}
                        onChange={(val) => setStudentForm((p) => ({ ...p, semester: val }))}
                        options={SEMESTER_OPTIONS}
                        placeholder="Select or type semester"
                      />
                    </label>
                  </div>

                  <div className="auth-grid-2">
                    <label className="field-label">
                      Password *
                      <input
                        type="password"
                        className="field-input"
                        value={studentForm.password}
                        onChange={(e) => setStudentForm((p) => ({ ...p, password: e.target.value }))}
                        placeholder="Minimum 6 characters"
                        required
                      />
                    </label>
                    <label className="field-label">
                      Confirm Password *
                      <input
                        type="password"
                        className="field-input"
                        value={studentForm.confirmPassword}
                        onChange={(e) =>
                          setStudentForm((p) => ({ ...p, confirmPassword: e.target.value }))
                        }
                        placeholder="Repeat password"
                        required
                      />
                    </label>
                  </div>

                  <button type="submit" className="btn btn-primary auth-submit-btn">
                    Create Student Account
                    <Icon name="arrowRight" size={14} />
                  </button>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
