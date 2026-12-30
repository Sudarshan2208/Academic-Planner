import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import './AuthPage.css'

export default function AuthPage() {
  const { signIn, signUp, authError } = useAuth()
  const [mode, setMode] = useState('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [infoMessage, setInfoMessage] = useState('')
  const [localError, setLocalError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLocalError('')
    setInfoMessage('')

    if (!email.trim() || !password) {
      setLocalError('Please enter your email and password.')
      return
    }

    if (mode === 'signup' && !fullName.trim()) {
      setLocalError('Please enter your full name.')
      return
    }

    setSubmitting(true)
    try {
      if (mode === 'login') {
        await signIn(email, password)
      } else {
        const { data, error } = await signUp(email, password, fullName)
        if (!error && data?.user && !data?.session) {
          setInfoMessage(
            'Account created! Please check your email to confirm your address before signing in.'
          )
          setMode('login')
          setPassword('')
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  const displayError = localError || authError

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <span className="auth-brand">ACADEMIC-PLANNER</span>
          <h1 className="auth-title">
            {mode === 'login' ? 'Sign in to your account' : 'Create a student account'}
          </h1>
          <p className="auth-subtitle">
            {mode === 'login'
              ? 'Access your academic schedule, goals, and coursework.'
              : 'Sign up with your email to get started.'}
          </p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div className="auth-field">
              <label htmlFor="auth-full-name">Full Name</label>
              <input
                id="auth-full-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jane Doe"
                autoComplete="name"
                required
              />
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              autoComplete="email"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={6}
              required
            />
          </div>

          {displayError && (
            <div className="auth-alert auth-alert-error" role="alert">
              {displayError}
            </div>
          )}

          {infoMessage && (
            <div className="auth-alert auth-alert-info" role="status">
              {infoMessage}
            </div>
          )}

          <button type="submit" className="auth-submit" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          {mode === 'login' ? (
            <p>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                className="auth-switch-btn"
                onClick={() => {
                  setMode('signup')
                  setLocalError('')
                  setInfoMessage('')
                }}
              >
                Sign up
              </button>
            </p>
          ) : (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                className="auth-switch-btn"
                onClick={() => {
                  setMode('login')
                  setLocalError('')
                  setInfoMessage('')
                }}
              >
                Sign in
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
