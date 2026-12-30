import { useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import { AuthModal } from './AuthModal'
import './login.css'

const FEATURES = [
  {
    num: '01',
    title: 'Academic Work & Coursework',
    subtitle: 'Assignments, labs, tests, instructions & submission tracking',
    body: 'Manage personal tasks alongside official faculty-published assignments, attach guidelines and reference documents, track resubmissions, and read graded feedback in one structured ledger.',
  },
  {
    num: '02',
    title: 'Intelligent Workload Scheduling',
    subtitle: 'Signature constraint-aware study planner',
    body: 'Provide an effort estimate and deadline. The scheduler reads existing study blocks, personal goals, weekday/weekend sleep windows, and break buffers to propose conflict-free sessions—leaving your calendar untouched until you accept.',
  },
  {
    num: '03',
    title: 'Daily & Weekly Study Planner',
    subtitle: 'Time-block execution with conflict detection',
    body: 'Switch seamlessly between weekly and daily schedules, link blocks directly to assignments or personal goals, and receive immediate alerts whenever sessions overlap or intrude on sleep.',
  },
  {
    num: '04',
    title: 'Personal Goals & Sleep Protection',
    subtitle: 'Balanced output beyond coursework',
    body: 'Track independent skill-building goals with weekly hour targets and target dates while protecting your weekday and weekend rest windows through a visual 24-hour circadian schedule.',
  },
  {
    num: '05',
    title: 'Workload Insights & Notifications',
    subtitle: 'Capacity visibility and timely alerts',
    body: 'Inspect scheduled versus completed hours, remaining goal commitments, overloaded days, and open capacity—paired with an alert center covering publications, deadlines, grades, and announcements.',
  },
]

export function LoginPage({
  inviteCodes = [],
  accounts = [],
  onRegisterAdmin,
  onRegisterStudent,
  onLoginSuccess,
  onCreateInviteCode,
}) {
  const [authState, setAuthState] = useState({
    open: false,
    mode: 'login',
    role: 'student',
  })
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    message: '',
  })
  const [contactSent, setContactSent] = useState(false)

  function openAuth(mode = 'login', role = 'student') {
    setAuthState({ open: true, mode, role })
  }

  function handleContactSubmit(e) {
    e.preventDefault()
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) return
    setContactSent(true)
    setContactForm({ name: '', email: '', message: '' })
  }

  return (
    <div className="lp-root">
      {/* STICKY SWISS HEADER */}
      <header className="lp-header">
        <a href="#top" className="lp-brand">
          <span className="lp-brand-square" aria-hidden="true" />
          <strong>Academic Planner</strong>
        </a>

        <nav className="lp-nav" aria-label="Landing sections">
          <a href="#features">Features</a>
          <a href="#workflow">How It Works</a>
          <a href="#roles">Roles</a>
          <a href="#about">About Us</a>
          <a href="#contact">Contact</a>
        </nav>

        <div className="lp-header-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => openAuth('login', 'student')}
          >
            Log in
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => openAuth('signup', 'student')}
          >
            Sign up
          </button>
        </div>
      </header>

      <main id="top">
        {/* ARCHITECTURAL HERO */}
        <section className="lp-hero">
          <div className="lp-hero-left">
            <p className="eyebrow">Academic Management &amp; Workload Intelligence</p>
            <h1>
              Academic planning, <em>engineered</em> around human time.
            </h1>
            <p className="lp-hero-lead">
              A structured workspace connecting institutional coursework, faculty grading, personal productivity goals, and sleep-protected intelligent scheduling for students and administrators.
            </p>
            <div className="lp-hero-cta">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openAuth('signup', 'student')}
              >
                Join as Student
                <Icon name="arrowRight" size={14} />
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => openAuth('signup', 'admin')}
              >
                Register as Admin
              </button>
            </div>
            <div className="lp-hero-meta font-mono">
              <span>Already registered?</span>
              <button type="button" onClick={() => openAuth('login', 'student')}>
                Student Login
              </button>
              <span>/</span>
              <button type="button" onClick={() => openAuth('login', 'admin')}>
                Admin Login
              </button>
            </div>
          </div>

          <div className="lp-hero-right" aria-label="System scheduling schematic">
            <div className="lp-schematic">
              <div className="lp-schem-top font-mono">
                <span>FIG. 01 — SCHEDULER ARCHITECTURE</span>
                <span>NO DATA PRE-LOADED</span>
              </div>

              <div className="lp-schem-row">
                <div className="lp-schem-node">
                  <span className="font-mono">INPUT A</span>
                  <strong>Deadlines &amp; Effort</strong>
                </div>
                <div className="lp-schem-node">
                  <span className="font-mono">INPUT B</span>
                  <strong>Sleep &amp; Break Rules</strong>
                </div>
                <div className="lp-schem-node">
                  <span className="font-mono">INPUT C</span>
                  <strong>Existing Blocks</strong>
                </div>
              </div>

              <div className="lp-schem-connector font-mono">
                <span>↓ CONSTRAINT EVALUATION ↓</span>
              </div>

              <div className="lp-schem-engine">
                <span className="font-mono">CORE ENGINE</span>
                <h3>Intelligent Study Slot Generator</h3>
                <p>Detects overlaps, honors rest windows, and flags capacity shortfalls before you accept.</p>
              </div>

              <div className="lp-schem-output">
                <div className="lp-out-line">
                  <span className="font-mono">PROPOSED</span>
                  <div className="lp-out-track">
                    <div style={{ width: '36%', background: 'var(--color-primary)' }} />
                    <div style={{ width: '28%', background: 'var(--color-accent)' }} />
                  </div>
                </div>
                <div className="lp-out-line">
                  <span className="font-mono">PROTECTED</span>
                  <div className="lp-out-track">
                    <div style={{ width: '34%', background: 'var(--color-text)' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CARBON INK INDEX STRIP */}
        <section className="lp-band-dark" aria-label="Core platform pillars">
          <div className="lp-pillar-row">
            <div>
              <span className="font-mono">01</span>
              <strong>Two Distinct Roles</strong>
              <p>Unified Admin / Faculty console and dedicated Student workspace.</p>
            </div>
            <div>
              <span className="font-mono">02</span>
              <strong>Join-Code Onboarding</strong>
              <p>Admins issue unique codes; students enroll cleanly after profile setup.</p>
            </div>
            <div>
              <span className="font-mono">03</span>
              <strong>Protected Rest Hours</strong>
              <p>Weekday and weekend sleep windows enforced inside every schedule.</p>
            </div>
            <div>
              <span className="font-mono">04</span>
              <strong>Clean Empty Start</strong>
              <p>Zero fabricated records—ready for your real data and backend database.</p>
            </div>
          </div>
        </section>

        {/* DETAILED FEATURE INDEX */}
        <section id="features" className="lp-section">
          <div className="lp-section-head">
            <p className="eyebrow">Platform capabilities</p>
            <h2>Every workflow connected inside one disciplined system.</h2>
          </div>

          <div className="lp-feature-ledger">
            {FEATURES.map((item) => (
              <article className="lp-feature-row" key={item.num}>
                <span className="lp-feature-num font-mono">{item.num}</span>
                <div className="lp-feature-title">
                  <h3>{item.title}</h3>
                  <span className="font-mono">{item.subtitle}</span>
                </div>
                <p className="lp-feature-body">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* INSTITUTIONAL JOIN CODE WORKFLOW */}
        <section id="workflow" className="lp-section lp-section-alt">
          <div className="lp-section-head">
            <p className="eyebrow">Access architecture</p>
            <h2>How institutions connect admins and students.</h2>
          </div>

          <div className="lp-steps-grid">
            <article className="lp-step">
              <span className="font-mono">STEP 01</span>
              <h3>Admin Creates Account</h3>
              <p>
                Faculty or department administrators register with personal details, institutional affiliation, department, and optional verification document upload.
              </p>
            </article>
            <article className="lp-step">
              <span className="font-mono">STEP 02</span>
              <h3>Generate Join Code</h3>
              <p>
                Inside onboarding or the Admin Console, generate unique cohort codes (formatted as <code>AP-DEPT-XXXX</code>) to distribute directly to enrolled students.
              </p>
            </article>
            <article className="lp-step">
              <span className="font-mono">STEP 03</span>
              <h3>Student Enrolls With Code</h3>
              <p>
                Students enter their personal and academic details, upload optional ID documentation, and submit the admin-issued join code to enter their workspace.
              </p>
            </article>
          </div>
        </section>

        {/* ROLE ENTRY SECTION */}
        <section id="roles" className="lp-section">
          <div className="lp-section-head">
            <p className="eyebrow">Choose your entry</p>
            <h2>Two roles. Dedicated interfaces.</h2>
          </div>

          <div className="lp-roles-grid">
            <article className="lp-role-panel">
              <span className="font-mono lp-role-tag">ROLE 01 · STUDENT</span>
              <h3>Student Workspace</h3>
              <p>
                Built for learners balancing official coursework, personal skill goals, sleep health, and weekly execution.
              </p>
              <ul>
                <li>View enrolled subjects &amp; published assignments</li>
                <li>Submit, resubmit, and track grades &amp; feedback</li>
                <li>Run Intelligent Workload Scheduler proposals</li>
                <li>Manage study calendar, goals, sleep &amp; insights</li>
              </ul>
              <div className="lp-role-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => openAuth('signup', 'student')}
                >
                  Sign up with join code
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => openAuth('login', 'student')}
                >
                  Student Login
                </button>
              </div>
            </article>

            <article className="lp-role-panel is-admin">
              <span className="font-mono lp-role-tag">ROLE 02 · ADMIN / FACULTY</span>
              <h3>Admin Console</h3>
              <p>
                Designed for instructors and department leads managing subjects, student onboarding codes, grading, and analytics.
              </p>
              <ul>
                <li>Generate &amp; manage student join codes</li>
                <li>Create, publish, and archive assignments</li>
                <li>Review submissions, grade &amp; send feedback</li>
                <li>Broadcast announcements &amp; view analytics</li>
              </ul>
              <div className="lp-role-actions">
                <button
                  type="button"
                  className="btn btn-ochre"
                  onClick={() => openAuth('signup', 'admin')}
                >
                  Register as Admin
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => openAuth('login', 'admin')}
                >
                  Admin Login
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* ABOUT US & CONTACT US */}
        <section id="about" className="lp-section lp-section-alt">
          <div className="lp-about-grid">
            <div>
              <p className="eyebrow">About us</p>
              <h2>Built for clarity, not clutter.</h2>
              <p className="lp-about-copy">
                Academic Planner is a collaborative web engineering project developed by <strong>Sudarshan</strong> (Frontend Architecture &amp; Design) and <strong>Tejas</strong> (Backend, PostgreSQL &amp; Supabase Integration).
              </p>
              <p className="lp-about-copy">
                Our objective is to replace fragmented spreadsheets, scattered deadlines, and rigid calendars with one calm, reliable academic workspace powered by constraint-aware personal planning.
              </p>
              <div className="lp-stack-row font-mono">
                <span>React 19</span>
                <span>Vite</span>
                <span>PostgreSQL</span>
                <span>Supabase</span>
                <span>Custom SVG</span>
              </div>
            </div>

            <div id="contact" className="lp-contact-box">
              <p className="eyebrow">Contact us</p>
              <h3>Send an inquiry</h3>
              <p className="lp-contact-note">
                Connect this form to your official institutional email or backend endpoint when deploying.
              </p>
              {contactSent ? (
                <div className="lp-contact-sent" role="status">
                  <Icon name="check" size={16} />
                  <span>Thank you — your message was captured in this preview session.</span>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="lp-contact-form">
                  <label className="field-label">
                    Your Name
                    <input
                      className="field-input"
                      value={contactForm.name}
                      onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Full name"
                      required
                    />
                  </label>
                  <label className="field-label">
                    Email Address
                    <input
                      type="email"
                      className="field-input"
                      value={contactForm.email}
                      onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="name@domain.com"
                      required
                    />
                  </label>
                  <label className="field-label">
                    Message
                    <textarea
                      className="field-textarea"
                      value={contactForm.message}
                      onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                      placeholder="Questions about institutional onboarding, support, or feedback…"
                      required
                    />
                  </label>
                  <button type="submit" className="btn btn-primary">
                    Submit Inquiry
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* FULL ARCHITECTURAL FOOTER */}
      <footer className="lp-footer">
        <div className="lp-footer-grid">
          <div className="lp-footer-brand">
            <div className="lp-brand is-light">
              <span className="lp-brand-square" aria-hidden="true" />
              <strong>Academic Planner</strong>
            </div>
            <p>
              Precision academic management and sleep-protected workload scheduling for higher education institutions.
            </p>
          </div>

          <div>
            <h4 className="font-mono">Platform</h4>
            <a href="#features">Features</a>
            <a href="#workflow">How It Works</a>
            <a href="#roles">Student &amp; Admin Roles</a>
          </div>

          <div>
            <h4 className="font-mono">Access</h4>
            <button type="button" onClick={() => openAuth('login', 'student')}>
              Student Login
            </button>
            <button type="button" onClick={() => openAuth('signup', 'student')}>
              Student Sign Up
            </button>
            <button type="button" onClick={() => openAuth('login', 'admin')}>
              Admin Login
            </button>
            <button type="button" onClick={() => openAuth('signup', 'admin')}>
              Admin Sign Up
            </button>
          </div>

          <div>
            <h4 className="font-mono">Organization</h4>
            <a href="#about">About Us</a>
            <a href="#contact">Contact Us</a>
            <span className="lp-footer-detail">contact@your-institution.edu</span>
            <span className="lp-footer-detail">Your Campus / Company Name</span>
          </div>
        </div>

        <div className="lp-footer-bottom font-mono">
          <span>© 2026 Academic Planner · Your Company Name</span>
          <span>Replace placeholder footer details before production launch</span>
        </div>
      </footer>

      <AuthModal
        key={`${authState.open}-${authState.mode}-${authState.role}`}
        open={authState.open}
        initialMode={authState.mode}
        initialRole={authState.role}
        inviteCodes={inviteCodes}
        accounts={accounts}
        onClose={() => setAuthState((p) => ({ ...p, open: false }))}
        onRegisterAdmin={onRegisterAdmin}
        onRegisterStudent={onRegisterStudent}
        onLoginSuccess={onLoginSuccess}
        onCreateInviteCode={onCreateInviteCode}
      />
    </div>
  )
}
