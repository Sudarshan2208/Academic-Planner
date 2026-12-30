import { useState, useMemo } from 'react';
import { DatePicker } from '../../../components/ui/DatePicker';
import {
  MIN_DURATION_MINUTES,
  MAX_DURATION_MINUTES,
  findConflictsForCandidate,
  formatTimeDisplay,
  getSessionEndTime,
  getTodayISO,
  validateSessionInput,
} from '../utils/sessionUtils';
import { sessionConflictsWithSleep } from '../../sleep-settings/utils/sleepUtils';

const DURATION_PRESETS = [30, 45, 60, 90, 120];

export function SessionModal({
  isOpen,
  initialSession,
  defaultDate,
  sessions,
  academicTasks = [],
  personalGoals = [],
  sleepSettings = null,
  onSave,
  onDelete,
  onClose,
}) {
  const isEditing = Boolean(initialSession?.id);

  const [form, setForm] = useState(() => ({
    title: initialSession?.title ?? '',
    date: initialSession?.date ?? defaultDate ?? getTodayISO(),
    startTime: initialSession?.startTime ?? '09:00',
    durationMinutes: initialSession?.durationMinutes ?? 60,
    linkedTaskId: initialSession?.linkedTaskId ?? '',
    linkedGoalId: initialSession?.linkedGoalId ?? '',
  }));

  const [errors, setErrors] = useState({});

  const conflicts = useMemo(() => {
    if (!form.date || !form.startTime || !form.durationMinutes) return [];
    return findConflictsForCandidate(form, sessions, initialSession?.id ?? null);
  }, [form, sessions, initialSession?.id]);

  const hasSleepConflict = useMemo(
    () => sessionConflictsWithSleep(form, sleepSettings),
    [form, sleepSettings]
  );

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
    const todayISO = getTodayISO();
    const validation = validateSessionInput(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    if (form.date < todayISO && (!isEditing || form.date !== initialSession?.date)) {
      setErrors((prev) => ({
        ...prev,
        date: 'Study sessions cannot be scheduled on past dates.',
      }));
      return;
    }
    if (hasSleepConflict) {
      return;
    }
    onSave(form);
  };

  return (
    <div
      className="sp-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sp-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sp-modal">
        <div className="sp-modal-header">
          <h2 id="sp-modal-title">
            {isEditing ? 'Edit Study Session' : 'New Study Session'}
          </h2>
          <button
            type="button"
            className="sp-icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="sp-form" noValidate>
          <div className="sp-field">
            <label htmlFor="sp-title">
              Title <span aria-hidden="true">*</span>
            </label>
            <input
              id="sp-title"
              type="text"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="e.g., Linear Algebra Problem Set"
              maxLength={100}
              autoFocus
            />
            {errors.title && <span className="sp-error">{errors.title}</span>}
          </div>

          <div className="sp-form-row">
            <div className="sp-field">
              <label htmlFor="sp-date">
                Date <span aria-hidden="true">*</span>
              </label>
              <DatePicker
                id="sp-date"
                value={form.date}
                onChange={(val) => handleChange('date', val)}
                placeholder="Choose session date"
                required
              />
              {errors.date && <span className="sp-error">{errors.date}</span>}
            </div>

            <div className="sp-field">
              <label htmlFor="sp-start-time">
                Start Time <span aria-hidden="true">*</span>
              </label>
              <input
                id="sp-start-time"
                type="time"
                value={form.startTime}
                onChange={(e) => handleChange('startTime', e.target.value)}
              />
              {errors.startTime && (
                <span className="sp-error">{errors.startTime}</span>
              )}
            </div>
          </div>

          <div className="sp-field">
            <label htmlFor="sp-duration">
              Duration (minutes) <span aria-hidden="true">*</span>
            </label>
            <div className="sp-duration-row">
              <input
                id="sp-duration"
                type="number"
                min={MIN_DURATION_MINUTES}
                max={MAX_DURATION_MINUTES}
                step={5}
                value={form.durationMinutes}
                onChange={(e) => handleChange('durationMinutes', e.target.value)}
              />
              <div className="sp-presets" role="group" aria-label="Duration presets">
                {DURATION_PRESETS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    className={`sp-preset-btn ${
                      Number(form.durationMinutes) === mins ? 'is-active' : ''
                    }`}
                    onClick={() => handleChange('durationMinutes', mins)}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>
            {errors.durationMinutes && (
              <span className="sp-error">{errors.durationMinutes}</span>
            )}
          </div>

          <div className="sp-form-row">
            <div className="sp-field">
              <label htmlFor="sp-linked-task">Linked Academic Task (optional)</label>
              <select
                id="sp-linked-task"
                value={form.linkedTaskId}
                onChange={(e) => handleChange('linkedTaskId', e.target.value)}
                disabled={academicTasks.length === 0}
              >
                <option value="">
                  {academicTasks.length === 0
                    ? 'No academic tasks available'
                    : 'None'}
                </option>
                {academicTasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="sp-field">
              <label htmlFor="sp-linked-goal">Linked Personal Goal (optional)</label>
              <select
                id="sp-linked-goal"
                value={form.linkedGoalId}
                onChange={(e) => handleChange('linkedGoalId', e.target.value)}
                disabled={personalGoals.length === 0}
              >
                <option value="">
                  {personalGoals.length === 0
                    ? 'No personal goals available'
                    : 'None'}
                </option>
                {personalGoals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasSleepConflict && (
            <div className="sp-warning-box" role="alert">
              <strong>Protected Sleep Hours:</strong> This session overlaps
              with your configured sleep schedule. Please choose a different
              time.
            </div>
          )}

          {conflicts.length > 0 && (
            <div className="sp-warning-box" role="alert">
              <strong>Overlap Warning:</strong> This session overlaps with{' '}
              {conflicts.length === 1 ? 'another session' : `${conflicts.length} sessions`}:
              <ul>
                {conflicts.map((c) => (
                  <li key={c.id}>
                    {c.title} ({formatTimeDisplay(c.startTime)} –{' '}
                    {formatTimeDisplay(getSessionEndTime(c.startTime, c.durationMinutes))})
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="sp-modal-actions">
            {isEditing && (
              <button
                type="button"
                className="sp-btn sp-btn-danger"
                onClick={() => onDelete(initialSession.id)}
              >
                Delete
              </button>
            )}
            <div className="sp-modal-actions-right">
              <button
                type="button"
                className="sp-btn sp-btn-secondary"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="sp-btn sp-btn-primary"
                disabled={hasSleepConflict}
              >
                {isEditing ? 'Save Changes' : 'Create Session'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
