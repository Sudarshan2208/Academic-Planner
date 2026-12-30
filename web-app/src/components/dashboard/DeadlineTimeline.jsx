import { useMemo, useState } from 'react'
import { formatHours, getDaysUntil, toISODate } from '../../utils/taskAdapter'
import './Dashboard.css'

export function DeadlineTimeline({ tasks = [], onOpenScheduler }) {
  const [todayISO] = useState(() => toISODate(new Date()))

  const plotted = useMemo(() => {
    const now = new Date(`${todayISO}T00:00:00`)
    return tasks
      .filter((t) => !t.completed && t.deadline)
      .map((t) => {
        const days = getDaysUntil(t.deadline, now)
        return { ...t, days }
      })
      .filter((t) => t.days !== null && t.days >= -2 && t.days <= 14)
      .sort((a, b) => a.days - b.days)
      .slice(0, 8)
  }, [tasks, todayISO])

  const dayTicks = [0, 3, 7, 10, 14]

  return (
    <section className="timeline-card folio-card" aria-label="14-day deadline horizon">
      <header className="panel-head">
        <div>
          <p className="eyebrow">Horizon map</p>
          <h2>14-Day Deadline Timeline</h2>
        </div>
        <span className="badge font-mono">{plotted.length} active</span>
      </header>

      <div className="timeline-axis-wrap">
        <div className="timeline-rail">
          {dayTicks.map((tick) => (
            <div
              key={tick}
              className="timeline-tick"
              style={{ left: `${(tick / 14) * 100}%` }}
            >
              <span className="font-mono">{tick === 0 ? 'Today' : `+${tick}d`}</span>
            </div>
          ))}
        </div>

        {plotted.length === 0 ? (
          <p className="panel-empty">No upcoming deadlines inside the next 14 days.</p>
        ) : (
          <div className="timeline-items">
            {plotted.map((item) => {
              const clamped = Math.max(0, Math.min(14, item.days))
              const leftPct = (clamped / 14) * 100
              const tone =
                item.days < 0
                  ? 'danger'
                  : item.days <= 2
                    ? 'warning'
                    : item.importance === 'High'
                      ? 'primary'
                      : 'info'
              const size = Math.max(12, Math.min(26, 10 + (Number(item.estimatedHours) || 1) * 2.5))
              return (
                <button
                  type="button"
                  key={item.id}
                  className="timeline-row"
                  onClick={() => onOpenScheduler?.(item)}
                  title={`Click to smart-schedule "${item.title}"`}
                >
                  <span className="timeline-row-meta">
                    <span className="timeline-code font-mono">{item.subjectCode || 'TASK'}</span>
                    <span className="timeline-name">{item.title}</span>
                  </span>
                  <span className="timeline-lane" aria-hidden="true">
                    <span className="timeline-stem" style={{ width: `${leftPct}%` }} />
                    <span
                      className={`timeline-node is-${tone}`}
                      style={{
                        left: `${leftPct}%`,
                        width: `${size}px`,
                        height: `${size}px`,
                      }}
                    />
                  </span>
                  <span className="timeline-effort font-mono">
                    {formatHours(item.estimatedHours)} ·{' '}
                    {item.days < 0 ? `${Math.abs(item.days)}d late` : item.days === 0 ? 'Today' : `${item.days}d`}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
