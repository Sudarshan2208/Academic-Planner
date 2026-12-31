import { useState, useMemo } from 'react'
import { Icon } from '../../../components/ui/Icon'
import { DatePicker } from '../../../components/ui/DatePicker'
import { TimePicker } from '../../../components/ui/TimePicker'
import {
  MIN_DURATION_MINUTES,
  MAX_DURATION_MINUTES,
  findConflictsForCandidate,
  formatTimeDisplay,
  getSessionEndTime,
  getTodayISO,
  validateSessionInput,
} from '../utils/sessionUtils'
import {
  getDayTimelineSegments,
  getFreeSlotsForDate,
  sessionConflictsWithCommitment,
  sessionConflictsWithSleep,
} from '../../sleep-settings/utils/sleepUtils'
import { formatMinutesAsDuration } from '../../../utils/taskAdapter'

const DURATION_PRESETS = [30, 45, 60, 90, 120]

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
  const isEditing = Boolean(initialSession?.id)

  const [form, setForm] = useState(() => ({
    title: initialSession?.title ?? '',
    date: initialSession?.date ?? defaultDate ?? getTodayISO(),
    startTime: initialSession?.startTime ?? '09:00',
    durationMinutes: initialSession?.durationMinutes ?? 60,
    linkedTaskId: initialSession?.linkedTaskId ?? '',
    linkedGoalId: initialSession?.linkedGoalId ?? '',
  }))

  const [errors, setErrors] = useState({})
  const [smartNote, setSmartNote] = useState('')

  const conflicts = useMemo(() => {
    if (!form.date || !form.startTime || !form.durationMinutes) return []
    return findConflictsForCandidate(form, sessions, initialSession?.id ?? null)
  }, [form, sessions, initialSession?.id])

  const hasSleepConflict = useMemo(
    () => sessionConflictsWithSleep(form, sleepSettings),
    [form, sleepSettings]
  )

  const commitmentConflict = useMemo(
    () => sessionConflictsWithCommitment(form, sleepSettings),
    [form, sleepSettings]
  )

  const freeSlots = useMemo(() => {
    if (!form.date) return []
    return getFreeSlotsForDate(
      form.date,
      sessions,
      sleepSettings,
      initialSession?.id ?? null,
      30
    )
  }, [form.date, sessions, sleepSettings, initialSession?.id])

  const timelineSegments = useMemo(() => {
    if (!form.date) return []
    return getDayTimelineSegments(
      form.date,
      sessions,
      sleepSettings,
      initialSession?.id ?? null
    )
  }, [form.date, sessions, sleepSettings, initialSession?.id])

  if (!isOpen) return null

  const handleChange = (field, value) => {
    setSmartNote('')
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  function handleSmartAllot() {
    const needed = Math.max(30, Number(form.durationMinutes) || 60)
    const exactFit = freeSlots.find((slot) => slot.durationMinutes >= needed)
    if (exactFit) {
      setForm((prev) => ({ ...prev, startTime: exactFit.startTime }))
      setSmartNote(
        `Allotted to open slot ${formatTimeDisplay(exactFit.startTime)} – ${formatTimeDisplay(
          getSessionEndTime(exactFit.startTime, needed)
        )}`
      )
      return
    }
    if (freeSlots.length > 0) {
      const largest = [...freeSlots].sort(
        (a, b) => b.durationMinutes - a.durationMinutes
      )[0]
      setForm((prev) => ({
        ...prev,
        startTime: largest.startTime,
        durationMinutes: Math.min(needed, largest.durationMinutes),
      }))
      setSmartNote(
        `Largest open slot is ${formatMinutesAsDuration(largest.durationMinutes)} at ${formatTimeDisplay(largest.startTime)}. Duration adjusted to fit.`
      )
      return
    }
    setSmartNote('No free slot left on this date. Pick another day.')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const todayISO = getTodayISO()
    const validation = validateSessionInput(form)
    if (!validation.valid) {
      setErrors(validation.errors)
      return
    }
    if (form.date < todayISO && (!isEditing || form.date !== initialSession?.date)) {
      setErrors((prev) => ({
        ...prev,
        date: 'Study sessions cannot be scheduled on past dates.',
      }))
      return
    }
    if (hasSleepConflict || commitmentConflict) {
      return
    }
    onSave(form)
  }

  return (
    <div
      className="sp-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sp-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="sp-modal sp-modal-wide">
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
            <Icon name="close" size={16} />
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
              placeholder="e.g., Data Structures Practice"
              maxLength={100}
              autoFocus
            />
            {errors.title && <span className="sp-error">{errors.title}</span>}
          </div>

          <div className="sp-field-row">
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
              <TimePicker
                id="sp-start-time"
                value={form.startTime}
                align="right"
                onChange={(val) => handleChange('startTime', val)}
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
            <div className="sp-field-row" style={{ alignItems: 'center' }}>
              <input
                id="sp-duration"
                type="number"
                className="font-mono"
                min={MIN_DURATION_MINUTES}
                max={MAX_DURATION_MINUTES}
                step={5}
                value={form.durationMinutes}
                onChange={(e) => handleChange('durationMinutes', e.target.value)}
              />
              <div className="sp-duration-presets" role="group" aria-label="Duration presets">
                {DURATION_PRESETS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    className={`sp-preset-btn ${Number(form.durationMinutes) === mins ? 'is-active' : ''}`}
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

          {/* VISUAL 24-HOUR FREE TIME MAP + ONE-CLICK SMART ALLOT */}
          <div className="sm-free-panel">
            <div className="sm-free-head">
              <div>
                <strong>Remaining Free Time</strong>
                <small>Green stretches are open outside sleep, classes &amp; booked blocks.</small>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleSmartAllot}
              >
                <Icon name="sparkles" size={12} />
                Smart allot
              </button>
            </div>

            <div className="tc-bar-track sm-bar-track" aria-label="24-hour free time bar">
              {timelineSegments.map((seg, idx) => (
                <div
                  key={`${seg.type}-${idx}`}
                  className={`tc-seg is-${seg.type}`}
                  title={`${seg.label}`}
                  style={{
                    left: `${(seg.start / 1440) * 100}%`,
                    width: `${((seg.end - seg.start) / 1440) * 100}%`,
                  }}
                />
              ))}
            </div>

            <div className="sm-slot-chips">
              {freeSlots.length === 0 ? (
                <span className="sm-no-slots">No open slots left on this day.</span>
              ) : (
                freeSlots.slice(0, 6).map((slot) => (
                  <button
                    key={`${slot.start}-${slot.end}`}
                    type="button"
                    className="sm-slot-chip font-mono"
                    onClick={() => {
                      setForm((prev) => ({ ...prev, startTime: slot.startTime }))
                      setSmartNote(
                        `Selected open window ${formatTimeDisplay(slot.startTime)} – ${formatTimeDisplay(slot.endTime)}`
                      )
                    }}
                  >
                    {slot.startTime}–{slot.endTime} ({formatMinutesAsDuration(slot.durationMinutes)})
                  </button>
                ))
              )}
            </div>

            {smartNote && <p className="sm-smart-note">{smartNote}</p>}
          </div>

          {hasSleepConflict && (
            <div className="sp-warning-box" role="alert">
              <strong>Protected Sleep Conflict:</strong> This time overlaps your configured sleep hours. Click <strong>Smart allot</strong> or choose a green open slot.
            </div>
          )}

          {!hasSleepConflict && commitmentConflict && (
            <div className="sp-warning-box" role="alert">
              <strong>Fixed Commitment Conflict:</strong> Overlaps <strong>{commitmentConflict.title}</strong> ({commitmentConflict.startTime}–{commitmentConflict.endTime}). Click <strong>Smart allot</strong> to move it to an open window.
            </div>
          )}

          {!hasSleepConflict && !commitmentConflict && conflicts.length > 0 && (
            <div className="sp-warning-box" role="status">
              <strong>Overlap warning:</strong> Overlaps with {conflicts.map((c) => c.title).join(', ')}.
            </div>
          )}

          <div className="sp-field-row">
            <div className="sp-field">
              <label htmlFor="sp-task">Link Academic Task (optional)</label>
              <select
                id="sp-task"
                value={form.linkedTaskId}
                onChange={(e) => handleChange('linkedTaskId', e.target.value)}
              >
                <option value="">None</option>
                {academicTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="sp-field">
              <label htmlFor="sp-goal">Link Personal Goal (optional)</label>
              <select
                id="sp-goal"
                value={form.linkedGoalId}
                onChange={(e) => handleChange('linkedGoalId', e.target.value)}
              >
                <option value="">None</option>
                {personalGoals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="sp-modal-footer">
            {isEditing && onDelete && (
              <button
                type="button"
                className="sp-btn sp-btn-danger"
                onClick={() => onDelete(initialSession.id)}
              >
                Delete
              </button>
            )}
            <button type="button" className="sp-btn sp-btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="sp-btn sp-btn-primary"
              disabled={hasSleepConflict || Boolean(commitmentConflict)}
            >
              {isEditing ? 'Save Changes' : 'Add Session'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
