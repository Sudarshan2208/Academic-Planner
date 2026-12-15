import './dashboard.css'
import FocusRecommendation from './FocusRecommendation.jsx'
import WorkloadSummary from './WorkloadSummary.jsx'
import UpcomingAcademicWork from './UpcomingAcademicWork.jsx'
import WeekPreview from './WeekPreview.jsx'

export default function DashboardPage({ onNavigate }) {
  const hour = new Date().getHours()
  const greeting =
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="dashboard-page">
      <section className="dashboard-heading">
        <div>
          <div className="dashboard-overline">YOUR ACADEMIC WEEK</div>
          <h1 className="dashboard-title">
            {greeting}, Student<span className="dashboard-title-accent">.</span>
          </h1>
          <p className="dashboard-subtitle">
            Your academic workload, with room for everything else.
          </p>
        </div>

        <button
          className="dashboard-action"
          type="button"
          onClick={() => onNavigate('Academic work')}
        >
          ＋ Add academic work
        </button>
      </section>

      <FocusRecommendation onOpenPlanner={() => onNavigate('Study planner')} />

      <WorkloadSummary />

      <section className="dashboard-content-grid">
        <UpcomingAcademicWork onViewAll={() => onNavigate('Academic work')} />
        <WeekPreview onOpenPlanner={() => onNavigate('Study planner')} />
      </section>

      <footer className="dashboard-footer">
        <span className="dashboard-footer-label">
          PLANNED AROUND YOUR PRIORITIES
        </span>
        <span>
          <i className="dashboard-footer-dot" />
          Sleep window protected
        </span>
        <span>
          <i className="dashboard-footer-dot" />
          One shared timeline
        </span>
      </footer>
    </div>
  )
}