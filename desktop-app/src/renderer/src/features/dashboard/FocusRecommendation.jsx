export default function FocusRecommendation({ onOpenPlanner }) {
  return (
    <section className="dashboard-focus">
      <div className="dashboard-focus-copy">
        <div className="dashboard-focus-label">
          ✳ &nbsp;YOUR NEXT BEST STEP
        </div>

        <h2 className="dashboard-focus-title">
          Start the database lab report today.
        </h2>

        <p className="dashboard-focus-description">
          It’s due tomorrow and needs about 2.5 hours. A focused start now
          gives you room to review it later.
        </p>

        <button
          className="dashboard-focus-link"
          type="button"
          onClick={onOpenPlanner}
        >
          Find a time in my planner <span aria-hidden="true">↗</span>
        </button>
      </div>

      <div className="dashboard-focus-art" aria-hidden="true">
        <div className="dashboard-focus-orbit dashboard-focus-orbit-one" />
        <div className="dashboard-focus-orbit dashboard-focus-orbit-two" />
        <div className="dashboard-focus-sun" />

        <div className="dashboard-focus-note">
          <span>FOCUS BLOCK</span>
          <strong>2.5h</strong>
          <i />
        </div>
      </div>
    </section>
  )
}