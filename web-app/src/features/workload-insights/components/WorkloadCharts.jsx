export function WorkloadCharts({ dailyBreakdown }) {
  const maxWorkloadHours = Math.max(
    8,
    ...dailyBreakdown.map((d) => Math.max(d.scheduledHours, d.availableHours))
  );

  const maxPlannedCompletedHours = Math.max(
    4,
    ...dailyBreakdown.map((d) => Math.max(d.scheduledHours, d.completedHours))
  );

  return (
    <div className="wi-charts-grid">
      <section className="wi-card" aria-labelledby="wi-workload-chart-title">
        <div className="wi-card-header">
          <h2 id="wi-workload-chart-title">Weekly Workload</h2>
          <span className="wi-tag wi-tag-estimated">
            Scheduled vs. Est. Capacity
          </span>
        </div>

        <div className="wi-legend">
          <span>
            <i className="wi-dot wi-dot-scheduled" /> Scheduled (hrs)
          </span>
          <span>
            <i className="wi-dot wi-dot-capacity" /> Est. Available (hrs)
          </span>
        </div>

        <div className="wi-bar-chart">
          {dailyBreakdown.map((day) => {
            const schedPct = Math.min(
              100,
              Math.round((day.scheduledHours / maxWorkloadHours) * 100)
            );
            const capPct = Math.min(
              100,
              Math.round((day.availableHours / maxWorkloadHours) * 100)
            );
            return (
              <div key={day.dateStr} className="wi-bar-col">
                <div className="wi-bar-pair">
                  <div
                    className="wi-bar wi-bar-scheduled"
                    style={{ height: `${schedPct}%` }}
                    title={`${day.weekday}: ${day.scheduledHours}h scheduled`}
                  />
                  <div
                    className="wi-bar wi-bar-capacity"
                    style={{ height: `${capPct}%` }}
                    title={`${day.weekday}: ${day.availableHours}h est. available`}
                  />
                </div>
                <span className="wi-bar-label">{day.weekday}</span>
                <span className="wi-bar-sub">{day.scheduledHours}h</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="wi-card" aria-labelledby="wi-planned-chart-title">
        <div className="wi-card-header">
          <h2 id="wi-planned-chart-title">Planned vs. Completed</h2>
          <span className="wi-tag wi-tag-actual">
            Scheduled vs. Actual
          </span>
        </div>

        <div className="wi-legend">
          <span>
            <i className="wi-dot wi-dot-scheduled" /> Planned (hrs)
          </span>
          <span>
            <i className="wi-dot wi-dot-completed" /> Completed (hrs)
          </span>
        </div>

        <div className="wi-bar-chart">
          {dailyBreakdown.map((day) => {
            const schedPct = Math.min(
              100,
              Math.round((day.scheduledHours / maxPlannedCompletedHours) * 100)
            );
            const compPct = Math.min(
              100,
              Math.round((day.completedHours / maxPlannedCompletedHours) * 100)
            );
            return (
              <div key={day.dateStr} className="wi-bar-col">
                <div className="wi-bar-pair">
                  <div
                    className="wi-bar wi-bar-scheduled"
                    style={{ height: `${schedPct}%` }}
                    title={`${day.weekday}: ${day.scheduledHours}h planned`}
                  />
                  <div
                    className="wi-bar wi-bar-completed"
                    style={{ height: `${compPct}%` }}
                    title={`${day.weekday}: ${day.completedHours}h completed`}
                  />
                </div>
                <span className="wi-bar-label">{day.weekday}</span>
                <span className="wi-bar-sub">
                  {day.completedHours}/{day.scheduledHours}h
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
