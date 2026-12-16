import { getGoalProgressPercent } from '../utils/goalUtils';

export function GoalCard({
  goal,
  loggedHours,
  onEdit,
  onToggleComplete,
  onToggleArchive,
  onDelete,
}) {
  const progressPercent = getGoalProgressPercent(
    loggedHours,
    goal.weeklyTargetHours
  );

  return (
    <article
      className={`pg-card ${goal.completed ? 'is-completed' : ''} ${
        goal.archived ? 'is-archived' : ''
      }`}
    >
      <div className="pg-card-top">
        <span className={`pg-priority pg-priority-${goal.priority}`}>
          {goal.priority}
        </span>
        <span
          className={`pg-status ${
            goal.completed ? 'is-done' : goal.archived ? 'is-archived' : ''
          }`}
        >
          {goal.completed
            ? 'Completed'
            : goal.archived
            ? 'Archived'
            : 'Active'}
        </span>
      </div>

      <h3 className="pg-card-title">{goal.title}</h3>
      {goal.description && (
        <p className="pg-card-desc">{goal.description}</p>
      )}

      <div className="pg-progress-section">
        <div className="pg-progress-header">
          <span>
            This week: <strong>{loggedHours}</strong> /{' '}
            {goal.weeklyTargetHours} hrs
          </span>
          <span>{progressPercent}%</span>
        </div>
        <div
          className="pg-progress-track"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Weekly progress for ${goal.title}`}
        >
          <div
            className="pg-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {goal.targetDate && (
        <p className="pg-target-date">Target date: {goal.targetDate}</p>
      )}

      <div className="pg-card-actions">
        <button
          type="button"
          className="pg-action-btn"
          onClick={() => onToggleComplete(goal.id)}
        >
          {goal.completed ? 'Reopen' : 'Complete'}
        </button>
        <button
          type="button"
          className="pg-action-btn"
          onClick={() => onEdit(goal)}
        >
          Edit
        </button>
        <button
          type="button"
          className="pg-action-btn"
          onClick={() => onToggleArchive(goal.id)}
        >
          {goal.archived ? 'Unarchive' : 'Archive'}
        </button>
        <button
          type="button"
          className="pg-action-btn is-danger"
          onClick={() => onDelete(goal.id)}
        >
          Delete
        </button>
      </div>
    </article>
  );
}
