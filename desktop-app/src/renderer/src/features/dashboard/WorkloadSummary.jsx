const summaryItems = [
  {
    label: 'OPEN ACADEMIC ITEMS',
    value: '08',
    detail: 'Across 4 subjects',
    icon: '▤',
    color: 'violet'
  },
  {
    label: 'DUE THIS WEEK',
    value: '03',
    detail: '1 deadline is high importance',
    icon: '↗',
    color: 'orange'
  },
  {
    label: 'ESTIMATED WORKLOAD',
    value: '12.5',
    unit: 'hrs',
    detail: 'Remaining work across subjects',
    icon: '◷',
    color: 'blue'
  },
  {
    label: 'STUDY TIME TO PLAN',
    value: '5.5',
    unit: 'hrs',
    detail: 'Estimated work without a session',
    icon: '＋',
    color: 'green'
  }
]

export default function WorkloadSummary() {
  return (
    <section className="dashboard-summary-grid" aria-label="Academic workload summary">
      {summaryItems.map((item) => (
        <article className="dashboard-summary-card" key={item.label}>
          <div className="dashboard-summary-top">
            <span>{item.label}</span>
            <span
              className={`dashboard-summary-icon ${item.color}`}
              aria-hidden="true"
            >
              {item.icon}
            </span>
          </div>

          <div className="dashboard-summary-value">
            {item.value}
            {item.unit && (
              <span className="dashboard-summary-unit"> {item.unit}</span>
            )}
          </div>

          <div className="dashboard-summary-foot">{item.detail}</div>
        </article>
      ))}
    </section>
  )
}