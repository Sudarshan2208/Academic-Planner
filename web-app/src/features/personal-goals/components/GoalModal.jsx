import { useState } from 'react';
import {
  MIN_WEEKLY_HOURS,
  MAX_WEEKLY_HOURS,
  PRIORITY_OPTIONS,
  validateGoalInput,
} from '../utils/goalUtils';

export function GoalModal({
  isOpen,
  initialGoal,
  onSave,
  onDelete,
  onClose,
}) {
  const isEditing = Boolean(initialGoal?.id);

  const [form, setForm] = useState(() => ({
    title: initialGoal?.title ?? '',
    description: initialGoal?.description ?? '',
    weeklyTargetHours: initialGoal?.weeklyTargetHours ?? 5,
    targetDate: initialGoal?.targetDate ?? '',
    priority: initialGoal?.priority ?? 'medium',
  }));

  const [errors, setErrors] = useState({});

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validation = validateGoalInput(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    onSave(form);
  };

  return (
    <div
      className="pg-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pg-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pg-modal">
        <div className="pg-modal-header">
          <h2 id="pg-modal-title">
            {isEditing ? 'Edit Personal Goal' : 'New Personal Goal'}
          </h2>
          <button
            type="button"
            className="pg-icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="pg-form" noValidate>
          <div className="pg-field">
            <label htmlFor="pg-title">
              Title <span aria-hidden="true">*</span>
            </label>
            <input
              id="pg-title"
              type="text"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="e.g., Master Calculus II"
              maxLength={100}
              autoFocus
            />
            {errors.title && <span className="pg-error">{errors.title}</span>}
          </div>

          <div className="pg-field">
            <label htmlFor="pg-description">Description</label>
            <textarea
              id="pg-description"
              rows={3}
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Optional notes or milestones..."
              maxLength={400}
            />
            {errors.description && (
              <span className="pg-error">{errors.description}</span>
            )}
          </div>

          <div className="pg-form-row">
            <div className="pg-field">
              <label htmlFor="pg-weekly-hours">
                Weekly Target Hours <span aria-hidden="true">*</span>
              </label>
              <input
                id="pg-weekly-hours"
                type="number"
                min={MIN_WEEKLY_HOURS}
                max={MAX_WEEKLY_HOURS}
                step={0.5}
                value={form.weeklyTargetHours}
                onChange={(e) =>
                  handleChange('weeklyTargetHours', e.target.value)
                }
              />
              {errors.weeklyTargetHours && (
                <span className="pg-error">{errors.weeklyTargetHours}</span>
              )}
            </div>

            <div className="pg-field">
              <label htmlFor="pg-priority">Priority</label>
              <select
                id="pg-priority"
                value={form.priority}
                onChange={(e) => handleChange('priority', e.target.value)}
              >
                {PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {errors.priority && (
                <span className="pg-error">{errors.priority}</span>
              )}
            </div>
          </div>

          <div className="pg-field">
            <label htmlFor="pg-target-date">Target Date (optional)</label>
            <input
              id="pg-target-date"
              type="date"
              value={form.targetDate}
              onChange={(e) => handleChange('targetDate', e.target.value)}
            />
            {errors.targetDate && (
              <span className="pg-error">{errors.targetDate}</span>
            )}
          </div>

          <div className="pg-modal-actions">
            {isEditing && (
              <button
                type="button"
                className="pg-btn pg-btn-danger"
                onClick={() => onDelete(initialGoal.id)}
              >
                Delete
              </button>
            )}
            <div className="pg-modal-actions-right">
              <button
                type="button"
                className="pg-btn pg-btn-secondary"
                onClick={onClose}
              >
                Cancel
              </button>
              <button type="submit" className="pg-btn pg-btn-primary">
                {isEditing ? 'Save Changes' : 'Create Goal'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
