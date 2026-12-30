import { useMemo, useState } from 'react'
import { addDaysISO, formatHours, toISODate } from '../../utils/taskAdapter'
import './weeklyWorkload.css'

export default function WeeklyWorkload({ sessions = [], onSelectDay }) {
  const [todayISO] = useState(() => toISODate(new Date()))

  const { days, totalMinutes, completedMinutes, maxMinutes } = useMemo(() => {
    const built = Array.from({ length: 7 }, (_, offset) => {
      const dateStr = addDaysISO(todayISO, offset)
      const d = new Date(`${dateStr}T00:00:00`)
      const daySessions = sessions.filter((s) => s.date === dateStr)
      const scheduled = daySessions.reduce(
        (sum, s) => sum + (Number(s.durationMinutes) || 0),
        0
      )
      const completed = daySessions.reduce(
        (sum, s) => (s.completed ? sum + (Number(s.durationMinutes) || 0) : sum),
        0
      )
      return {
        key: dateStr,
        label: offset === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' }),
        subLabel: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
        scheduled,
        completed,
        isToday: offset === 0,
        isOverloaded: scheduled > 360,
        count: daySessions.length,
      }
    })
    const total = built.reduce((sum, d) => sum + d.scheduled, 0)
    const done = built.reduce((sum, d) => sum + d.completed, 0)
    const peak = Math.max(180, ...built.map((d) => d.scheduled))
    return { days: built, totalMinutes: total, completedMinutes: done, maxMinutes: peak }
  }, [sessions, todayISO])

  const completionPct = totalMinutes > 0 ? Math.round((completedMinutes / totalMinutes) * 100) : 0
  const thresholdPct = Math.min(100, (360 / maxMinutes) * 100)

  return (
    <section className="weekly-workload folio-card" aria-label="Seven-day study workload outlook">
      <header className="weekly-header">
        <div>
          <p className="eyebrow">Seven-day cadence</p>
          <h2>Study Workload Outlook</h2>
          <p className="weekly-sub">
            Planned vs. completed study blocks across the coming week. Click any day to inspect in planner.
          </p>
        </div>
        <div className="weekly-metrics">
          <div className="weekly-metric-pill">
            <span>Planned</span>
            <strong className="font-mono">{formatHours(totalMinutes / 60)}</strong>
          </div>
          <div className="weekly-metric-pill is-done">
            <span>Completed</span>
            <strong className="font-mono">
              {formatHours(completedMinutes / 60)} ({completionPct}%)
            </strong>
          </div>
        </div>
      </header>

      <div className="weekly-chart-shell">
        {maxMinutes >= 360 && (
          <div
            className="weekly-threshold"
            style={{ bottom: `calc(${thresholdPct}% * 0.72 + 40px)` }}
            aria-hidden="true"
          >
            <span>6h limit</span>
          </div>
        )}

        <div className="weekly-bars" role="list">
          {days.map((day) => {
            const barPct = day.scheduled > 0 ? Math.max(8, (day.scheduled / maxMinutes) * 100) : 0
            const donePct = day.scheduled > 0 ? (day.completed / day.scheduled) * 100 : 0
            return (
              <button
                type="button"
                className={`weekly-day ${day.isToday ? 'is-today' : ''} ${day.isOverloaded ? 'is-overloaded' : ''}`}
                role="listitem"
                key={day.key}
                onClick={() => onSelectDay?.(day.key)}
                title={`${day.label} (${day.subLabel}): ${formatHours(day.scheduled / 60)} planned, ${formatHours(day.completed / 60)} completed`}
              >
                <span className="weekly-value font-mono">
                  {day.scheduled > 0 ? formatHours(day.scheduled / 60) : '—'}
                </span>
                <div className="weekly-track" aria-hidden="true">
                  {day.scheduled > 0 && (
                    <div className="weekly-bar" style={{ height: `${barPct}%` }}>
                      <div className="weekly-completed" style={{ height: `${donePct}%` }} />
                    </div>
                  )}
                </div>
                <span className="weekly-label">{day.label}</span>
                <span className="weekly-sublabel font-mono">{day.subLabel}</span>
              </button>
            )
          })}
        </div>
      </div>

      <footer className="weekly-legend">
        <span>
          <i className="weekly-dot is-planned" /> Planned
        </span>
        <span>
          <i className="weekly-dot is-completed" /> Completed
        </span>
        <span>
          <i className="weekly-dot is-overload" /> Above 6h threshold
        </span>
      </footer>
    </section>
  )
}
