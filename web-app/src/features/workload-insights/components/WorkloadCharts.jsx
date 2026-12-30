import { formatHours } from '../../../utils/taskAdapter'

export function WorkloadCharts({ dailyBreakdown = [], allocation = null }) {
  const maxDayHours = Math.max(
    6,
    ...dailyBreakdown.map((d) => Math.max(d.scheduledHours + d.availableHours, 10))
  )
  const maxScheduled = Math.max(
    6,
    ...dailyBreakdown.map((d) => d.scheduledHours)
  )

  const totalAlloc = Math.max(
    0.1,
    (allocation?.taskHours || 0) + (allocation?.goalHours || 0) + (allocation?.generalHours || 0)
  )
  const radius = 52
  const circ = 2 * Math.PI * radius
  const taskLen = ((allocation?.taskHours || 0) / totalAlloc) * circ
  const goalLen = ((allocation?.goalHours || 0) / totalAlloc) * circ
  const genLen = ((allocation?.generalHours || 0) / totalAlloc) * circ

  const hasAlloc =
    (allocation?.taskHours || 0) +
      (allocation?.goalHours || 0) +
      (allocation?.generalHours || 0) >
    0

  return (
    <div className="wi-charts-grid">
      <section className="wi-card folio-card" aria-labelledby="wi-daily-chart-title">
        <div className="wi-card-head">
          <div>
            <p className="eyebrow">Daily execution</p>
            <h2 id="wi-daily-chart-title">Scheduled vs. Completed Hours</h2>
          </div>
          <span className="badge font-mono">7-day window</span>
        </div>

        <div className="wi-bar-chart">
          {dailyBreakdown.map((day) => {
            const schedPct = (day.scheduledHours / maxScheduled) * 100
            const donePct =
              day.scheduledHours > 0
                ? (day.completedHours / day.scheduledHours) * 100
                : 0
            return (
              <div
                key={day.dateStr}
                className={`wi-bar-col ${day.isToday ? 'is-today' : ''} ${day.isOverloaded ? 'is-over' : ''}`}
              >
                <span className="wi-bar-num font-mono">
                  {day.scheduledHours > 0 ? `${day.scheduledHours}h` : '—'}
                </span>
                <div className="wi-bar-track">
                  {day.scheduledHours > 0 && (
                    <div className="wi-bar-fill" style={{ height: `${Math.max(8, schedPct)}%` }}>
                      <div className="wi-bar-done" style={{ height: `${donePct}%` }} />
                    </div>
                  )}
                </div>
                <span className="wi-bar-day">{day.isToday ? 'Today' : day.weekday.slice(0, 3)}</span>
                <span className="wi-bar-date font-mono">{day.dayNumber}</span>
              </div>
            )
          })}
        </div>

        <div className="wi-legend">
          <span><i style={{ background: '#b4cec7' }} /> Scheduled</span>
          <span><i style={{ background: 'var(--color-primary)' }} /> Completed</span>
          <span><i style={{ background: '#d9985a' }} /> Overloaded (&gt;6h)</span>
        </div>
      </section>

      <section className="wi-card folio-card" aria-labelledby="wi-alloc-title">
        <div className="wi-card-head">
          <div>
            <p className="eyebrow">Effort mix</p>
            <h2 id="wi-alloc-title">Time Allocation</h2>
          </div>
          <span className="badge badge-primary font-mono">
            {hasAlloc ? formatHours(totalAlloc) : '0h'}
          </span>
        </div>

        <div className="wi-donut-layout">
          <div className="wi-donut-wrap">
            <svg viewBox="0 0 140 140" width="140" height="140" aria-label="Time allocation donut chart">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="var(--color-surface-inset)"
                strokeWidth="18"
              />
              {hasAlloc && (
                <>
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="var(--color-primary)"
                    strokeWidth="18"
                    strokeDasharray={`${taskLen} ${circ}`}
                    transform="rotate(-90 70 70)"
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="var(--color-info)"
                    strokeWidth="18"
                    strokeDasharray={`${goalLen} ${circ}`}
                    strokeDashoffset={-taskLen}
                    transform="rotate(-90 70 70)"
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="var(--color-ochre)"
                    strokeWidth="18"
                    strokeDasharray={`${genLen} ${circ}`}
                    strokeDashoffset={-(taskLen + goalLen)}
                    transform="rotate(-90 70 70)"
                  />
                </>
              )}
              <text x="70" y="68" textAnchor="middle" className="wi-donut-val">
                {hasAlloc ? formatHours(totalAlloc) : '0h'}
              </text>
              <text x="70" y="84" textAnchor="middle" className="wi-donut-lbl">
                planned
              </text>
            </svg>
          </div>

          <div className="wi-alloc-rows">
            <div className="wi-alloc-row">
              <span><i style={{ background: 'var(--color-primary)' }} /> Academic Tasks</span>
              <strong className="font-mono">{formatHours(allocation?.taskHours || 0)}</strong>
            </div>
            <div className="wi-alloc-row">
              <span><i style={{ background: 'var(--color-info)' }} /> Personal Goals</span>
              <strong className="font-mono">{formatHours(allocation?.goalHours || 0)}</strong>
            </div>
            <div className="wi-alloc-row">
              <span><i style={{ background: 'var(--color-ochre)' }} /> General Focus</span>
              <strong className="font-mono">{formatHours(allocation?.generalHours || 0)}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="wi-card folio-card wi-span-2" aria-labelledby="wi-cap-title">
        <div className="wi-card-head">
          <div>
            <p className="eyebrow">Sleep-protected budget</p>
            <h2 id="wi-cap-title">Daily Awake Capacity Breakdown</h2>
          </div>
          <span className="badge font-mono">Scheduled vs. Remaining free time</span>
        </div>

        <div className="wi-cap-rows">
          {dailyBreakdown.map((day) => {
            const schedW = (day.scheduledHours / maxDayHours) * 100
            const freeW = (day.availableHours / maxDayHours) * 100
            return (
              <div className="wi-cap-row" key={day.dateStr}>
                <span className="wi-cap-day font-mono">
                  {day.weekday.slice(0, 3)} {day.dayNumber}
                </span>
                <div className="wi-cap-track">
                  <div className="wi-cap-sched" style={{ width: `${schedW}%` }} />
                  <div className="wi-cap-free" style={{ width: `${freeW}%` }} />
                </div>
                <span className="wi-cap-meta font-mono">
                  {day.scheduledHours}h busy · {day.availableHours}h open
                </span>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
