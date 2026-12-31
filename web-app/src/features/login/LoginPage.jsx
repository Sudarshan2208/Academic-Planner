import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import { AuthModal } from './AuthModal'
import './login.css'

const FEATURES = [
  {
    num: '01',
    icon: 'work',
    title: 'Academic Work & Coursework',
    subtitle: 'Assignments, labs, tests, instructions & submission tracking',
    body: 'Manage personal tasks alongside official faculty-published assignments, attach guidelines and reference documents, track resubmissions, and read graded feedback in one structured ledger.',
  },
  {
    num: '02',
    icon: 'sparkles',
    title: 'Intelligent Workload Scheduling',
    subtitle: 'Signature constraint-aware study planner',
    body: 'Provide an effort estimate and deadline. The scheduler reads existing study blocks, personal goals, weekday/weekend sleep windows, and break buffers to propose conflict-free sessions—leaving your calendar untouched until you accept.',
  },
  {
    num: '03',
    icon: 'calendar',
    title: 'Daily & Weekly Study Planner',
    subtitle: 'Time-block execution with conflict detection',
    body: 'Switch seamlessly between weekly and daily schedules, link blocks directly to assignments or personal goals, and receive immediate alerts whenever sessions overlap or intrude on sleep.',
  },
  {
    num: '04',
    icon: 'moon',
    title: 'Personal Goals & Sleep Protection',
    subtitle: 'Balanced output beyond coursework',
    body: 'Track independent skill-building goals with weekly hour targets and target dates while protecting your weekday and weekend rest windows through a visual 24-hour circadian schedule.',
  },
  {
    num: '05',
    icon: 'insights',
    title: 'Workload Insights & Cohort Tracking',
    subtitle: 'Capacity visibility and submission status',
    body: 'Students inspect scheduled versus completed hours and overloaded days. Admins publish work inside subject slots and track exactly who submitted and who didn’t.',
  },
]

const HERO_SHOWCASE = [
  {
    id: 'schedule',
    tab: 'Smart Schedule',
    icon: 'sparkles',
    title: 'Plan realistically before every deadline',
    caption: 'Automatic study planning built around your real schedule.',
    points: [
      { icon: 'sparkles', label: 'Deadline-aware slot suggestions', desc: 'Breaks estimated effort into manageable study blocks.' },
      { icon: 'calendar', label: 'Existing calendar respected', desc: 'Avoids overlapping with sessions or goals you already booked.' },
      { icon: 'check', label: 'You stay in control', desc: 'Review proposals first—nothing changes until you accept.' },
      { icon: 'alert', label: 'Shortfall detection', desc: 'Warns clearly when available time is tight before a due date.' },
    ],
  },
  {
    id: 'sleep',
    tab: 'Sleep Guard',
    icon: 'moon',
    title: 'Protect your rest and recovery',
    caption: 'Rest boundaries enforced across every plan and session.',
    points: [
      { icon: 'moon', label: 'Weekday & weekend schedules', desc: 'Set separate bedtimes and wake-up times for each.' },
      { icon: 'clock', label: 'Custom break buffers', desc: 'Keep breathing room between consecutive study blocks.' },
      { icon: 'alert', label: 'Sleep conflict warnings', desc: 'Flags any session that cuts into protected sleep hours.' },
      { icon: 'insights', label: 'Live awake capacity', desc: 'Updates available weekly study time automatically.' },
    ],
  },
  {
    id: 'subjects',
    tab: 'Subject Slots',
    icon: 'coursework',
    title: 'Built for admins and enrolled students',
    caption: 'Structured subject boards from publication to grading.',
    points: [
      { icon: 'coursework', label: 'Dedicated subject slots', desc: 'Publish assignments, labs, tests, and projects per course.' },
      { icon: 'shield', label: 'Join-code onboarding', desc: 'Admins generate unique codes for students to enroll.' },
      { icon: 'check', label: 'Submission tracking', desc: 'See instantly who has submitted and who has not.' },
      { icon: 'award', label: 'Grades & feedback', desc: 'Post marks, notes, and course announcements directly.' },
    ],
  },
  {
    id: 'goals',
    tab: 'Personal Goals',
    icon: 'goals',
    title: 'Grow beyond regular coursework',
    caption: 'Track personal learning alongside academic deadlines.',
    points: [
      { icon: 'goals', label: 'Weekly target hours', desc: 'Set realistic goals with optional target dates and priority.' },
      { icon: 'calendar', label: 'Linked study sessions', desc: 'Progress updates from completed sessions linked to a goal.' },
      { icon: 'archive', label: 'Active & archived states', desc: 'Keep completed or paused goals organized without clutter.' },
      { icon: 'user', label: 'Independent student mode', desc: 'Use the personal workspace even without joining an admin.' },
    ],
  },
]

function useScrollReveal(rootRef) {
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const elements = Array.from(root.querySelectorAll('[data-reveal]'))
    if (elements.length === 0) return

    if (typeof IntersectionObserver === 'undefined') {
      elements.forEach((el) => el.classList.add('is-visible'))
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.14, rootMargin: '0px 0px -30px 0px' }
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [rootRef])
}

export function LoginPage({
  inviteCodes = [],
  accounts = [],
  onRegisterAdmin,
  onRegisterStudent,
  onLoginSuccess,
  onCreateInviteCode,
}) {
  const pageRef = useRef(null)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [activeSection, setActiveSection] = useState('features')
  const [modeIndex, setModeIndex] = useState(0)
  const [autoCycle, setAutoCycle] = useState(true)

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

  useScrollReveal(pageRef)

  // Scroll progress bar & active navigation section highlight
  useEffect(() => {
    const sectionIds = ['features', 'workflow', 'roles', 'about', 'contact']
    function handleScroll() {
      const doc = document.documentElement
      const max = doc.scrollHeight - doc.clientHeight
      setScrollProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0)

      const offset = window.scrollY + 140
      let current = sectionIds[0]
      for (const id of sectionIds) {
        const el = document.getElementById(id)
        if (el && el.offsetTop <= offset) current = id
      }
      setActiveSection(current)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Gentle auto-cycling hero feature showcase (pauses on user click)
  useEffect(() => {
    if (!autoCycle) return
    const timer = window.setInterval(() => {
      setModeIndex((prev) => (prev + 1) % HERO_SHOWCASE.length)
    }, 4200)
    return () => window.clearInterval(timer)
  }, [autoCycle])

  const activeSlide = HERO_SHOWCASE[modeIndex]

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
    <div className="lp-root" ref={pageRef}>
      {/* STICKY HEADER + SCROLL PROGRESS INDICATOR */}
      <header className="lp-header">
        <a href="#top" className="lp-brand">
          <span className="lp-brand-square" aria-hidden="true" />
          <strong>Academic Planner</strong>
        </a>

        <nav className="lp-nav" aria-label="Landing sections">
          {[
            ['features', 'Features'],
            ['workflow', 'How It Works'],
            ['roles', 'Roles'],
            ['about', 'About Us'],
            ['contact', 'Contact'],
          ].map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className={activeSection === id ? 'is-active' : ''}
            >
              {label}
            </a>
          ))}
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

        <div
          className="lp-scroll-bar"
          style={{ transform: `scaleX(${scrollProgress})` }}
          aria-hidden="true"
        />
      </header>

      <main id="top">
        {/* ANIMATED DARK NAVY HERO */}
        <section className="lp-hero">
          <div className="lp-hero-bg-grid" aria-hidden="true" />
          <div className="lp-hero-orb lp-orb-a" aria-hidden="true" />
          <div className="lp-hero-orb lp-orb-b" aria-hidden="true" />

          <div className="lp-hero-left lp-hero-enter">
            <p className="eyebrow">Academic Management &amp; Workload Intelligence</p>
            <h1>
              Academic planning, <em>engineered</em> around human time.
            </h1>
            <p className="lp-hero-lead">
              A structured workspace connecting institutional coursework, faculty submission tracking, personal productivity goals, and sleep-protected intelligent scheduling for students and administrators.
            </p>
            <div className="lp-hero-cta">
              <button
                type="button"
                className="btn btn-primary lp-cta-pulse"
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

          {/* INTERACTIVE UNIQUE FEATURE SHOWCASE */}
          <div className="lp-hero-right lp-hero-enter lp-delay-2" aria-label="Unique feature showcase">
            <div className="lp-showcase">
              <div className="lp-sc-tabs" role="tablist" aria-label="Platform highlights">
                {HERO_SHOWCASE.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === modeIndex}
                    className={`lp-sc-tab ${idx === modeIndex ? 'is-active' : ''}`}
                    onClick={() => {
                      setAutoCycle(false)
                      setModeIndex(idx)
                    }}
                  >
                    <Icon name={slide.icon} size={13} />
                    <span>{slide.tab}</span>
                  </button>
                ))}
              </div>

              <div className="lp-sc-body" key={activeSlide.id}>
                <div className="lp-sc-copy">
                  <span className="lp-live-pill font-mono">
                    <i className="lp-live-dot" aria-hidden="true" />
                    {activeSlide.tab}
                  </span>
                  <h3>{activeSlide.title}</h3>
                  <p>{activeSlide.caption}</p>
                </div>

                <div className="lp-sc-points">
                  {activeSlide.points.map((pt, idx) => (
                    <div
                      className="lp-sc-point"
                      key={pt.label}
                      style={{ animationDelay: `${idx * 60}ms` }}
                    >
                      <span className="lp-sc-point-icon" aria-hidden="true">
                        <Icon name={pt.icon} size={15} />
                      </span>
                      <div>
                        <strong>{pt.label}</strong>
                        <small>{pt.desc}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lp-sc-footer">
                <div className="lp-sc-dots" aria-hidden="true">
                  {HERO_SHOWCASE.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      tabIndex={-1}
                      className={idx === modeIndex ? 'is-active' : ''}
                      onClick={() => {
                        setAutoCycle(false)
                        setModeIndex(idx)
                      }}
                    />
                  ))}
                </div>
                <span className="font-mono">Click any tab to preview</span>
              </div>
            </div>
          </div>
        </section>

        {/* PILLARS STRIP */}
        <section className="lp-band-dark" aria-label="Core platform pillars">
          <div className="lp-pillar-row">
            {[
              ['01', 'Two Distinct Roles', 'Admin / Faculty console and dedicated Student workspace.'],
              ['02', 'Join-Code Onboarding', 'Admins issue unique codes; students enroll cleanly.'],
              ['03', 'Protected Rest Hours', 'Weekday and weekend sleep windows enforced automatically.'],
              ['04', 'Clean Empty Start', 'Zero pre-loaded records—ready for your real data.'],
            ].map(([num, title, desc], idx) => (
              <div
                key={num}
                data-reveal="up"
                style={{ '--reveal-delay': `${idx * 70}ms` }}
              >
                <span className="font-mono">{num}</span>
                <strong>{title}</strong>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FEATURE LEDGER */}
        <section id="features" className="lp-section">
          <div className="lp-section-head" data-reveal="up">
            <p className="eyebrow">Platform capabilities</p>
            <h2>Every workflow connected inside one disciplined system.</h2>
          </div>

          <div className="lp-feature-ledger">
            {FEATURES.map((item, idx) => (
              <article
                className="lp-feature-row"
                key={item.num}
                data-reveal="up"
                style={{ '--reveal-delay': `${idx * 65}ms` }}
              >
                <div className="lp-feature-meta-col">
                  <span className="lp-feature-num font-mono">{item.num}</span>
                  <span className="lp-feature-icon" aria-hidden="true">
                    <Icon name={item.icon} size={16} />
                  </span>
                </div>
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
          <div className="lp-section-head" data-reveal="up">
            <p className="eyebrow">Access architecture</p>
            <h2>How institutions connect admins and students.</h2>
          </div>

          <div className="lp-steps-grid">
            {[
              [
                'STEP 01',
                'Admin Creates Account',
                'Faculty or department administrators register with personal details, institutional affiliation, and department.',
              ],
              [
                'STEP 02',
                'Generate Join Code',
                'Create unique cohort codes formatted as AP-DEPT-XXXX inside onboarding or the Admin Console.',
              ],
              [
                'STEP 03',
                'Student Enrolls With Code',
                'Students enter USN, email, password, and the admin join code—or join independently for personal planning.',
              ],
            ].map(([tag, title, copy], idx) => (
              <article
                className="lp-step"
                key={tag}
                data-reveal="up"
                style={{ '--reveal-delay': `${idx * 90}ms` }}
              >
                <span className="font-mono">{tag}</span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>

        {/* ROLE ENTRY SECTION */}
        <section id="roles" className="lp-section">
          <div className="lp-section-head" data-reveal="up">
            <p className="eyebrow">Choose your entry</p>
            <h2>Two roles. Dedicated interfaces.</h2>
          </div>

          <div className="lp-roles-grid">
            <article className="lp-role-panel" data-reveal="up">
              <div className="lp-role-photo">
                <img
                  src="/images/student-workspace.jpg"
                  alt="Calm student study desk with laptop and notebook"
                  loading="lazy"
                />
              </div>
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
                  Sign up as Student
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

            <article
              className="lp-role-panel is-admin"
              data-reveal="up"
              style={{ '--reveal-delay': '90ms' }}
            >
              <div className="lp-role-photo">
                <img
                  src="/images/faculty-planning.jpg"
                  alt="Modern university faculty office desk with organized course binders"
                  loading="lazy"
                />
              </div>
              <span className="font-mono lp-role-tag">ROLE 02 · ADMIN / FACULTY</span>
              <h3>Admin Console</h3>
              <p>
                Designed for instructors and department leads managing subject slots, student join codes, submissions, and cohort load.
              </p>
              <ul>
                <li>Create subject slots &amp; publish assignments</li>
                <li>Track exactly who submitted and who didn&apos;t</li>
                <li>Generate &amp; manage student join codes</li>
                <li>Broadcast announcements &amp; review cohort workload</li>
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
            <div data-reveal="up">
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
              <figure className="lp-about-photo">
                <img
                  src="/images/balanced-rhythm.jpg"
                  alt="Peaceful evening desk representing sleep-protected academic balance"
                  loading="lazy"
                />
                <figcaption>
                  Designed so students finish coursework on time without sacrificing healthy rest.
                </figcaption>
              </figure>
            </div>

            <div
              id="contact"
              className="lp-contact-box"
              data-reveal="up"
              style={{ '--reveal-delay': '80ms' }}
            >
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

      {/* FOOTER */}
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
