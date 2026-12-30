import { useState } from 'react'
import './login.css'

export function LoginPage({ onContinue }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    setMessage('Account sign-in is not connected yet.')
    setPassword('')
  }

  return (
    <main className="login-page">
      <section className="login-intro">
        <div className="login-brand">
          <span className="login-brand-mark">AP</span>
          Academic-Planner
        </div>

        <div className="login-intro-content">
          <p className="login-eyebrow">STUDENT WORKSPACE</p>

          <h1>Plan your week with confidence.</h1>

          <p>
            Organize deadlines, manage academic workloads
            and make time for your personal goals.
          </p>

          <div className="login-feature-list">
            <span>✓ Academic deadlines</span>
            <span>✓ Weekly study planning</span>
            <span>✓ Workload insights</span>
          </div>
        </div>
      </section>

      <section className="login-form-section">
        <div className="login-form-card">
          <h2>Welcome back</h2>
          <p>Open your Academic-Planner workspace.</p>

          <form onSubmit={handleSubmit}>
            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="student@example.com"
                autoComplete="email"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </label>

            <button type="submit" className="login-submit">
              Sign in
            </button>
          </form>

          {message && <p role="status">{message}</p>}

          <button
            type="button"
            className="login-demo"
            onClick={onContinue}
          >
            Continue to demo workspace
          </button>

          <p className="login-note">
            Demo mode uses this browser's planner data.
          </p>
        </div>
      </section>
    </main>
  )
}