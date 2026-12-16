import { useMemo } from 'react';
import { computeWorkloadInsights } from './utils/insightsUtils';
import { WorkloadCharts } from './components/WorkloadCharts';
import './workloadInsights.css';

export function WorkloadInsightsPage({
  sessions = [],
  goals = [],
  sleepSettings = null,
  academicTasks = [],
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
  );

  const hasAnyData = sessions.length > 0 || goals.length > 0;

  return (
    <main className="wi-container">
      <header className="wi-header">
        <div>
          <h1 className="wi-title">Workload Insights</h1>
          <p className="wi-subtitle">
            Real-time summary of your scheduled study blocks, completed hours,
            personal goal targets, and sleep-protected capacity.
          </p>
        </div>
      </header>

      {!hasAnyData && (
        <div className="wi-empty-banner">
          <p>
            No study sessions or personal goals recorded yet. Add sessions in{' '}
            <strong>Study Planner</strong> or targets in{' '}
            <strong>Personal Goals</strong> to see your workload insights.
          </p>
        </div>
      )}

      <section className="wi-kpi-grid" aria-label="Key workload metrics">
        <article className="wi-kpi-card">
          <div className="wi-kpi-top">
            <span className="wi-kpi-label">Today&apos;s Scheduled</span>
            <span className="wi-tag wi-tag-scheduled">Scheduled</span>
          </div>
          <p className="wi-kpi-value">{insights.todayScheduledHours} hrs</p>
        </article>

        <article className="wi-kpi-card">
          <div className="wi-kpi-top">
            <span className="wi-kpi-label">Weekly Scheduled</span>
            <span className="wi-tag wi-tag-scheduled">Scheduled</span>
          </div>
          <p className="wi-kpi-value">{insights.weeklyScheduledHours} hrs</p>
        </article>

        <article className="wi-kpi-card">
          <div className="wi-kpi-top">
            <span className="wi-kpi-label">Completed This Week</span>
            <span className="wi-tag wi-tag-actual">Actual</span>
          </div>
          <p className="wi-kpi-value">{insights.weeklyCompletedHours} hrs</p>
          <p className="wi-kpi-note">Counts completed sessions only</p>
        </article>

        <article className="wi-kpi-card">
          <div className="wi-kpi-top">
            <span className="wi-kpi-label">Remaining Goal Hours</span>
            <span className="wi-tag wi-tag-estimated">Estimated</span>
          </div>
          <p className="wi-kpi-value">{insights.remainingGoalHours} hrs</p>
          <p className="wi-kpi-note">Across active personal goals</p>
        </article>

        <article className="wi-kpi-card">
          <div className="wi-kpi-top">
            <span className="wi-kpi-label">Available Capacity</span>
            <span className="wi-tag wi-tag-estimated">Estimated</span>
          </div>
          <p className="wi-kpi-value">
            {insights.weeklyAvailableCapacityHours} hrs
          </p>
          <p className="wi-kpi-note">
            After scheduled sessions &amp; protected sleep
          </p>
        </article>
      </section>

      <WorkloadCharts dailyBreakdown={insights.dailyBreakdown} />

      <div className="wi-bottom-grid">
        <section className="wi-card" aria-labelledby="wi-days-heading">
          <h2 id="wi-days-heading" className="wi-section-title">
            Overloaded &amp; Free Days
          </h2>

          <div className="wi-day-lists">
            <div>
              <h3 className="wi-sub-heading">Overloaded Days (&gt;6h scheduled)</h3>
              {insights.overloadedDays.length === 0 ? (
                <p className="wi-muted">No overloaded days this week.</p>
              ) : (
                <ul className="wi-pill-list">
                  {insights.overloadedDays.map((d) => (
                    <li key={d.dateStr} className="wi-pill wi-pill-warn">
                      {d.weekday} {d.dayNumber} ({d.scheduledHours}h)
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="wi-sub-heading">Free Days (0h scheduled)</h3>
              {insights.freeDays.length === 0 ? (
                <p className="wi-muted">Every day has at least one session.</p>
              ) : (
                <ul className="wi-pill-list">
                  {insights.freeDays.map((d) => (
                    <li key={d.dateStr} className="wi-pill wi-pill-free">
                      {d.weekday} {d.dayNumber}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {insights.hasTaskData && (
          <section className="wi-card" aria-labelledby="wi-tasks-heading">
            <h2 id="wi-tasks-heading" className="wi-section-title">
              Unscheduled High-Priority Tasks
            </h2>
            {insights.upcomingHighPriorityTasks.length === 0 ? (
              <p className="wi-muted">
                All high-priority academic tasks are scheduled or completed.
              </p>
            ) : (
              <ul className="wi-task-list">
                {insights.upcomingHighPriorityTasks.map((task) => (
                  <li key={task.id} className="wi-task-item">
                    <span>{task.title}</span>
                    {task.dueDate && (
                      <span className="wi-task-due">Due {task.dueDate}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
