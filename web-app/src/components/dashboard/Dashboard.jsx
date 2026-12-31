import { useMemo, useState } from 'react'
import { Icon } from '../ui/Icon'
import WeeklyWorkload from './WeeklyWorkload'
import { DeadlineTimeline } from './DeadlineTimeline'
import {
  formatDeadlineLabel,
  formatHours,
  formatMinutesAsDuration,
  getDeadlineTone,
  getLinkedMinutesForTask,
  toISODate,
} from '../../utils/taskAdapter'
import { getWeeklyLoggedHours } from '../../features/personal-goals/utils/goalUtils'
import { formatTimeDisplay } from '../../features/study-planner/utils/sessionUtils'
import './Dashboard.css'

const importanceOrder = { High: 3, Medium: 2, Low: 1 }

const WORKSPACE_GUIDE = [
  { id: 'Academic Work', label: 'Academic Work', desc: 'Add tasks, labs, exams & deadlines', icon: 'work', accent: 'work' },
  { id: 'Coursework', label: 'Coursework', desc: 'View published assignments & grades', icon: 'coursework', accent: 'coursework' },
  { id: 'Study planner', label: 'Study Planner', desc: 'Plan weekly & daily study blocks', icon: 'calendar', accent: 'planner' },
  { id: 'Personal goals', label: 'Personal Goals', desc: 'Track weekly learning targets', icon: 'goals', accent: 'goals' },
  { id: 'Sleep Settings', label: 'Time & Commitments', desc: 'Block classes, fixed tasks & sleep hours', icon: 'clock', accent: 'sleep' },
]

function Dashboard({
  tasks = [],
  canonicalTasks = [],
  studentProfile = null,
  currentAccount = null,
  isIndependent = false,
  sessions = [],
  goals = [],
  announcements = [],
  onNavigate,
  onToggleTaskComplete,
  onToggleSessionComplete,
  onOpenScheduler,
}) {
  const [todayISO] = useState(() => toISODate(new Date()))
  const [sectionTab, setSectionTab] = useState('today')

  const {
    pendingTasks,
    upcomingTasks,
    overdueTasks,
    totalWorkloadHours,
    scheduledNextWeekMinutes,
    completedNextWeekMinutes,
    priorityTasks,
    upcomingSessions,
    focusCandidate,
    activeGoals,
  } = useMemo(() => {
    const today = new Date(`${todayISO}T00:00:00`)
    const weekEnd = new Date(today)
    weekEnd.setDate(weekEnd.getDate() + 7)

    const source = canonicalTasks.length > 0 ? canonicalTasks : tasks
    const pending = source.filter((t) => !t.completed && t.status !== 'Completed')

    const parseDay = (t) => new Date(`${t.deadline}T00:00:00`)

    const upcoming = pending.filter((t) => {
      if (!t.deadline) return false
      const d = parseDay(t)
      return d >= today && d < weekEnd
    })

    const overdue = pending.filter((t) => {
      if (!t.deadline) return false
      return parseDay(t) < today
    })

    const workload = pending.reduce((sum, t) => sum + (Number(t.estimatedHours) || 0), 0)

    const weekSessions = sessions.filter((s) => {
      const start = new Date(`${s.date}T${s.startTime || '00:00'}`)
      return start >= today && start < weekEnd
    })

    const schedMins = weekSessions.reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0)
    const doneMins = weekSessions.reduce(
      (sum, s) => (s.completed ? sum + (Number(s.durationMinutes) || 0) : sum),
      0
    )

    const sortedPriority = [...pending]
      .sort(
        (a, b) =>
          (a.deadline || '9999-99-99').localeCompare(b.deadline || '9999-99-99') ||
          (importanceOrder[b.importance] || 0) - (importanceOrder[a.importance] || 0)
      )
      .slice(0, 6)

    const nextSessions = sessions
      .filter((s) => !s.completed && s.date >= todayISO)
      .sort((a, b) => a.date.localeCompare(b.date) || (a.startTime || '').localeCompare(b.startTime || ''))
      .slice(0, 5)

    const candidate =
      sortedPriority.find((t) => {
        const linked = getLinkedMinutesForTask(t.id, sessions)
        return linked < (Number(t.estimatedHours) || 1) * 60
      }) || sortedPriority[0] || null

    const visibleGoals = goals.filter((g) => !g.archived && !g.completed)

    return {
      pendingTasks: pending,
      upcomingTasks: upcoming,
      overdueTasks: overdue,
      totalWorkloadHours: workload,
      scheduledNextWeekMinutes: schedMins,
      completedNextWeekMinutes: doneMins,
      priorityTasks: sortedPriority,
      upcomingSessions: nextSessions,
      focusCandidate: candidate,
      activeGoals: visibleGoals,
    }
  }, [tasks, canonicalTasks, sessions, goals, todayISO])

  const studentName =
    studentProfile?.studentName?.trim() || currentAccount?.fullName?.trim() || ''

  return (
    <section className="dashboard">
      <header className="page-header">
        <div className="page-header-copy">
          <p className="eyebrow">
            {studentProfile?.course
              ? `${studentProfile.course}${studentProfile.semester ? ` · ${studentProfile.semester}` : ''}`
              : 'Home Dashboard'}
          </p>
          <h1>{studentName ? `Welcome, ${studentName}` : 'Overview'}</h1>
          <p>
            A clear summary of what needs attention this week, with quick links to every tool in your workspace.
          </p>
        </div>

        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate?.('Academic Work')}
          >
            <Icon name="plus" size={14} />
            Add task
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onOpenScheduler?.(focusCandidate)}
          >
            <Icon name="sparkles" size={14} />
            Smart plan
          </button>
        </div>
      </header>

      {/* 4 DISTINCT COLOR-CODED STAT CARDS */}
      <div className="dash-kpi-grid" role="region" aria-label="Key academic metrics">
        <article className="kpi-card is-work">
          <div className="kpi-card-top">
            <span className="kpi-label">Pending Work</span>
            <span className="kpi-icon"><Icon name="work" size={16} /></span>
          </div>
          <strong className="kpi-num">{pendingTasks.length}</strong>
          <span className="kpi-foot">
            {overdueTasks.length > 0
              ? `${overdueTasks.length} overdue`
              : isIndependent
                ? 'Personal academic tasks'
                : 'Active tasks & coursework'}
          </span>
        </article>

        <article className="kpi-card is-coursework">
          <div className="kpi-card-top">
            <span className="kpi-label">Due Within 7 Days</span>
            <span className="kpi-icon"><Icon name="clock" size={16} /></span>
          </div>
          <strong className="kpi-num">{upcomingTasks.length}</strong>
          <span className="kpi-foot">Upcoming deadlines</span>
        </article>

        <article className="kpi-card is-insights">
          <div className="kpi-card-top">
            <span className="kpi-label">Estimated Workload</span>
            <span className="kpi-icon"><Icon name="insights" size={16} /></span>
          </div>
          <strong className="kpi-num">{formatHours(totalWorkloadHours)}</strong>
          <span className="kpi-foot">Hours left to complete</span>
        </article>

        <article className="kpi-card is-planner">
          <div className="kpi-card-top">
            <span className="kpi-label">Study Planned (7d)</span>
            <span className="kpi-icon"><Icon name="calendar" size={16} /></span>
          </div>
          <strong className="kpi-num">
            {formatMinutesAsDuration(scheduledNextWeekMinutes)}
          </strong>
          <span className="kpi-foot">
            {formatMinutesAsDuration(completedNextWeekMinutes)} completed so far
          </span>
        </article>
      </div>

      {/* CALM VIEW SWITCHER — SO INFORMATION NEVER CRAMS */}
      <div className="dash-tabs" role="tablist" aria-label="Overview sections">
        <button
          type="button"
          role="tab"
          aria-selected={sectionTab === 'today'}
          className={sectionTab === 'today' ? 'is-active' : ''}
          onClick={() => setSectionTab('today')}
        >
          Summary &amp; Guide
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sectionTab === 'deadlines'}
          className={sectionTab === 'deadlines' ? 'is-active' : ''}
          onClick={() => setSectionTab('deadlines')}
        >
          Deadlines &amp; Queue ({priorityTasks.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sectionTab === 'goals'}
          className={sectionTab === 'goals' ? 'is-active' : ''}
          onClick={() => setSectionTab('goals')}
        >
          {isIndependent
            ? `Personal Goals (${activeGoals.length})`
            : `Goals & Notices (${activeGoals.length + announcements.length})`}
        </button>
      </div>

      {/* TAB 1: CALM SUMMARY + WORKSPACE GUIDE */}
      {sectionTab === 'today' && (
        <div className="dash-main-grid">
          <div className="dash-col-stack">
            {focusCandidate && (
              <aside className="focus-banner">
                <div className="focus-banner-body">
                  <p className="eyebrow">Recommended next step</p>
                  <h3>{focusCandidate.title}</h3>
                  <p>
                    {formatDeadlineLabel(focusCandidate.deadline)} ·{' '}
                    {formatHours(focusCandidate.estimatedHours)} estimated ·{' '}
                    {formatMinutesAsDuration(getLinkedMinutesForTask(focusCandidate.id, sessions))} planned
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onOpenScheduler?.(focusCandidate)}
                >
                  Suggest slots
                  <Icon name="arrowRight" size={13} />
                </button>
              </aside>
            )}

            <WeeklyWorkload
              sessions={sessions}
              onSelectDay={() => onNavigate?.('Study planner')}
            />
          </div>

          <div className="dash-col-stack">
            <section className="dash-panel">
              <header className="panel-head">
                <div>
                  <p className="eyebrow">Workspace map</p>
                  <h2>Explore Your Tools</h2>
                </div>
              </header>
              <div className="guide-list">
                {WORKSPACE_GUIDE.filter((item) => !isIndependent || item.id !== 'Coursework').map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`guide-row is-${item.accent}`}
                    onClick={() => onNavigate?.(item.id)}
                  >
                    <span className="guide-icon">
                      <Icon name={item.icon} size={17} />
                    </span>
                    <span className="guide-copy">
                      <strong>{item.label}</strong>
                      <small>{item.desc}</small>
                    </span>
                    <Icon name="chevronRight" size={15} className="guide-arrow" />
                  </button>
                ))}
              </div>
            </section>

            {upcomingSessions.length > 0 && (
              <section className="dash-panel">
                <header className="panel-head">
                  <div>
                    <p className="eyebrow">Coming up</p>
                    <h2>Next Study Sessions</h2>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onNavigate?.('Study planner')}
                  >
                    Calendar
                  </button>
                </header>
                <ul className="session-feed">
                  {upcomingSessions.slice(0, 3).map((session) => (
                    <li className="session-feed-item" key={session.id}>
                      <button
                        type="button"
                        className={`check-circle ${session.completed ? 'is-checked' : ''}`}
                        aria-label={`Mark ${session.title} completed`}
                        onClick={() => onToggleSessionComplete?.(session.id)}
                      >
                        {session.completed && <Icon name="check" size={11} strokeWidth={2.4} />}
                      </button>
                      <div className="session-feed-body">
                        <strong>{session.title}</strong>
                        <span className="font-mono">
                          {session.date} · {formatTimeDisplay(session.startTime)} ·{' '}
                          {formatMinutesAsDuration(session.durationMinutes)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DEADLINES & PRIORITY QUEUE */}
      {sectionTab === 'deadlines' && (
        <div className="dash-two-col">
          <section className="dash-panel">
            <header className="panel-head">
              <div>
                <p className="eyebrow">Urgency order</p>
                <h2>Priority Tasks</h2>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onNavigate?.('Academic Work')}
              >
                Manage tasks
              </button>
            </header>

            {priorityTasks.length === 0 ? (
              <div className="panel-empty-box">
                <p>No pending tasks yet.</p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onNavigate?.('Academic Work')}
                >
                  Add first task
                </button>
              </div>
            ) : (
              <ul className="priority-list">
                {priorityTasks.map((task) => {
                  const linkedMins = getLinkedMinutesForTask(task.id, sessions)
                  const targetMins = Math.max(30, (Number(task.estimatedHours) || 1) * 60)
                  const pct = Math.min(100, Math.round((linkedMins / targetMins) * 100))
                  const tone = getDeadlineTone(task.deadline, task.completed)
                  return (
                    <li className="priority-item" key={task.id}>
                      {task.source !== 'portal' ? (
                        <button
                          type="button"
                          className="check-circle"
                          aria-label={`Mark ${task.title} complete`}
                          onClick={() => onToggleTaskComplete?.(task.id)}
                        />
                      ) : (
                        <span className="portal-dot" title="Published assignment" />
                      )}
                      <div className="priority-item-body">
                        <div className="priority-item-top">
                          <strong>{task.title}</strong>
                          <span className={`badge badge-${tone === 'neutral' ? 'info' : tone}`}>
                            {formatDeadlineLabel(task.deadline)}
                          </span>
                        </div>
                        <div className="priority-item-meta font-mono">
                          <span>{task.subjectCode || task.subject}</span>
                          <span>·</span>
                          <span>{formatMinutesAsDuration(linkedMins)} / {formatHours(task.estimatedHours)}</span>
                        </div>
                        <div className="micro-progress">
                          <div style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onOpenScheduler?.(task)}
                      >
                        Plan
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <DeadlineTimeline
            tasks={canonicalTasks.length > 0 ? canonicalTasks : tasks}
            onOpenScheduler={onOpenScheduler}
          />
        </div>
      )}

      {/* TAB 3: GOALS & NOTICES */}
      {sectionTab === 'goals' && (
        <div className="dash-two-col">
          <section className="dash-panel">
            <header className="panel-head">
              <div>
                <p className="eyebrow">Outside coursework</p>
                <h2>Active Personal Goals</h2>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onNavigate?.('Personal goals')}
              >
                Open goals
              </button>
            </header>

            {activeGoals.length === 0 ? (
              <div className="panel-empty-box">
                <p>No personal goals created yet.</p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onNavigate?.('Personal goals')}
                >
                  Create a goal
                </button>
              </div>
            ) : (
              <div className="goal-strip">
                {activeGoals.map((goal) => {
                  const logged = getWeeklyLoggedHours(goal.id, sessions)
                  const target = Math.max(0.5, Number(goal.weeklyTargetHours) || 1)
                  const pct = Math.min(100, Math.round((logged / target) * 100))
                  return (
                    <div className="goal-strip-item" key={goal.id}>
                      <div className="goal-strip-head">
                        <strong>{goal.title}</strong>
                        <span className="font-mono">
                          {formatHours(logged)} / {formatHours(target)}
                        </span>
                      </div>
                      <div className="goal-strip-bar">
                        <div style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {!isIndependent && (
            <section className="dash-panel">
              <header className="panel-head">
                <div>
                  <p className="eyebrow">From faculty</p>
                  <h2>Announcements</h2>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onNavigate?.('Coursework')}
                >
                  Coursework
                </button>
              </header>

              {announcements.length === 0 ? (
                <div className="panel-empty-box">
                  <p>No faculty announcements posted yet.</p>
                </div>
              ) : (
                <ul className="ann-feed">
                  {announcements.map((ann) => (
                    <li key={ann.id} className="ann-feed-item">
                      <div className="ann-feed-meta">
                        <span className="badge badge-info">{ann.subjectCode}</span>
                        {ann.pinned && <span className="badge badge-warning">Pinned</span>}
                        <span className="ann-author">{ann.author}</span>
                      </div>
                      <strong>{ann.title}</strong>
                      <p>{ann.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      )}
    </section>
  )
}

export default Dashboard
