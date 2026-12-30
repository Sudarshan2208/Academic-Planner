import { useMemo } from 'react'
import { Icon } from '../../components/ui/Icon'
import { computeWorkloadInsights } from './utils/insightsUtils'
import { WorkloadCharts } from './components/WorkloadCharts'
import { formatDeadlineLabel, formatHours } from '../../utils/taskAdapter'
import './workloadInsights.css'

export function WorkloadInsightsPage({
  sessions = [],
  goals = [],
  sleepSettings = null,
  academicTasks = [],
  onOpenScheduler,
}) {
  const insights = useMemo(
    () =>
      computeWorkloadInsights({
        sessions,
        goals,
        sleepSettings,
        academicTasks,
      }),
    [sessions, goals, sleepSettings, academicTasks]
  )

  const allocation = useMemo(() => {
    const taskMins = sessions.reduce(
      (sum, s) => (s.linkedTaskId ? sum + (Number(s.durationMinutes) || 0) : sum),
      0
    )
    const goalMins = sessions.reduce(
      (sum, s) => (!s.linkedTaskId && s.linkedGoalId ? sum + (Number(s.durationMinutes) || 0) : sum),
      0
    )
    const genMins = sessions.reduce(
      (sum, s) => (!s.linkedTaskId && !s.linkedGoalId ? sum + (Number(s.durationMinutes) || 0) : sum),
      0
    )
    return {
      taskHours: Math.round((taskMins / 60) * 10) / 10,
      goalHours: Math.round((goalMins / 60) * 10) / 10,
      generalHours: Math.round((genMins / 60) * 10) / 10,
    }
  }, [sessions])

  const subjectBreakdown = useMemo(() => {
    const map = new Map()
    academicTasks
      .filter((t) => !t.completed)
      .forEach((task) => {
        const key = task.subjectCode || task.subject || 'GEN'
        const current = map.get(key) || { code: key, label: task.subject, est: 0, planned: 0 }
        current.est += Number(task.estimatedHours) || 0
        const linkedMins = sessions
          .filter((s) => s.linkedTaskId === task.id)
          .reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0)
        current.planned += linkedMins / 60
        map.set(key, current)
      })
    return Array.from(map.values()).sort((a, b) => b.est - a.est)
  }, [academicTasks, sessions])

  const maxSubj = Math.max(1, ...subjectBreakdown.map((s) => Math.max(s.est, s.planned)))
  const adherence =
    insights.weeklyScheduledHours > 0
      ? Math.round((insights.weeklyCompletedHours / insights.weeklyScheduledHours) * 100)
      : 0

  return (
    <section className="wi-container">
      <header className="page-header is-insights">
        <div className="page-header-copy">
          <p className="eyebrow">Capacity intelligence</p>
          <h1>Workload Insights</h1>
          <p>
            Unified view of scheduled study blocks, completed output, pending academic effort, personal goal targets, and sleep-protected capacity.
          </p>
        </div>
        {onOpenScheduler && (
          <div className="page-header-actions">
            <button type="button" className="btn btn-primary" onClick={() => onOpenScheduler(null)}>
              <Icon name="sparkles" size={15} />
              Plan open work
            </button>
          </div>
        )}
      </header>

      <div className="wi-kpi-strip">
        <article className="wi-kpi-cell">
          <span>Weekly Scheduled</span>
          <strong className="font-mono">{formatHours(insights.weeklyScheduledHours)}</strong>
          <small>Across study planner</small>
        </article>
        <article className="wi-kpi-cell is-accent">
          <span>Completed This Week</span>
          <strong className="font-mono">{formatHours(insights.weeklyCompletedHours)}</strong>
          <small>{adherence}% schedule adherence</small>
        </article>
        <article className="wi-kpi-cell">
          <span>Remaining Goal Target</span>
          <strong className="font-mono">{formatHours(insights.remainingGoalHours)}</strong>
          <small>Active personal goals</small>
        </article>
        <article className="wi-kpi-cell">
          <span>Open Weekly Capacity</span>
          <strong className="font-mono">{formatHours(insights.weeklyAvailableCapacityHours)}</strong>
          <small>After sleep &amp; booked blocks</small>
        </article>
      </div>

      <WorkloadCharts dailyBreakdown={insights.dailyBreakdown} allocation={allocation} />

      <div className="wi-bottom-grid">
        <section className="wi-card folio-card">
          <div className="wi-card-head">
            <div>
              <p className="eyebrow">By course</p>
              <h2>Subject Effort vs. Planned</h2>
            </div>
          </div>

          {subjectBreakdown.length === 0 ? (
            <p className="wi-muted">
              No pending academic tasks connected yet. Add work in Academic Work to compare effort against planned calendar time.
            </p>
          ) : (
            <div className="wi-subj-list">
              {subjectBreakdown.map((item) => (
                <div className="wi-subj-row" key={item.code}>
                  <div className="wi-subj-head">
                    <strong>
                      <code className="font-mono">{item.code}</code> {item.label}
                    </strong>
                    <span className="font-mono">
                      {formatHours(item.planned)} / {formatHours(item.est)}
                    </span>
                  </div>
                  <div className="wi-subj-bars">
                    <div
                      className="wi-subj-est"
                      style={{ width: `${(item.est / maxSubj) * 100}%` }}
                    />
                    <div
                      className="wi-subj-plan"
                      style={{ width: `${Math.min(100, (item.planned / maxSubj) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="wi-card folio-card">
          <div className="wi-card-head">
            <div>
              <p className="eyebrow">Risk check</p>
              <h2>Unscheduled High-Priority Work</h2>
            </div>
            <span className={`badge ${insights.upcomingHighPriorityTasks.length > 0 ? 'badge-warning' : 'badge-success'}`}>
              {insights.upcomingHighPriorityTasks.length} flagged
            </span>
          </div>

          {insights.upcomingHighPriorityTasks.length === 0 ? (
            <p className="wi-muted">
              Every high-priority academic task has at least one scheduled study block.
            </p>
          ) : (
            <ul className="wi-risk-list">
              {insights.upcomingHighPriorityTasks.map((task) => (
                <li key={task.id} className="wi-risk-item">
                  <div>
                    <strong>{task.title}</strong>
                    <span className="font-mono">
                      {task.subjectCode || task.subject} · {formatDeadlineLabel(task.deadline || task.dueDate)} · {formatHours(task.estimatedHours)}
                    </span>
                  </div>
                  {onOpenScheduler && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onOpenScheduler(task)}
                    >
                      <Icon name="sparkles" size={13} />
                      Plan
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="wi-overload-box">
            <h3>Overloaded Days (&gt;6h)</h3>
            {insights.overloadedDays.length === 0 ? (
              <p className="wi-muted">No overloaded days detected this week.</p>
            ) : (
              <div className="wi-pill-row">
                {insights.overloadedDays.map((d) => (
                  <span key={d.dateStr} className="badge badge-warning">
                    {d.weekday.slice(0, 3)} {d.dayNumber} ({d.scheduledHours}h)
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </section>
  )
}
