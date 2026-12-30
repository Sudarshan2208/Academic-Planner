import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../../../components/ui/Icon'
import { generateAssignmentStudySuggestions } from '../utils/workloadScheduler'
import { formatTimeDisplay, getSessionEndTime } from '../utils/sessionUtils'
import { formatMinutesAsDuration } from '../../../utils/taskAdapter'
import '../../../components/ui/ui.css'

export function SmartSchedulerDrawer({
  open,
  initialTask = null,
  availableTasks = [],
  existingSessions = [],
  sleepSettings = null,
  onAcceptSession,
  onAcceptAll,
  onClose,
}) {
  const selectableTasks = useMemo(
    () => availableTasks.filter((t) => !t.completed && t.deadline),
    [availableTasks]
  )

  const [selectedTaskId, setSelectedTaskId] = useState(
    () => initialTask?.id || selectableTasks[0]?.id || ''
  )
  const [effortHours, setEffortHours] = useState(() =>
    initialTask?.estimatedHours ? String(initialTask.estimatedHours) : ''
  )
  const [maxBlockMinutes, setMaxBlockMinutes] = useState(90)
  const [preferredWindow, setPreferredWindow] = useState('balanced')
  const [breakOverride, setBreakOverride] = useState(
    () => String(sleepSettings?.breakMinutes ?? 15)
  )
  const [maxDailyMinutes, setMaxDailyMinutes] = useState(240)
  const [dismissedIds, setDismissedIds] = useState(() => new Set())
  const [acceptedIds, setAcceptedIds] = useState(() => new Set())

  const activeTask = useMemo(
    () =>
      initialTask && initialTask.id === selectedTaskId
        ? initialTask
        : selectableTasks.find((t) => t.id === selectedTaskId) ||
          initialTask ||
          selectableTasks[0] ||
          null,
    [initialTask, selectableTasks, selectedTaskId]
  )

  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const effectiveEffortMinutes = useMemo(() => {
    const parsed = Number(effortHours)
    if (effortHours !== '' && Number.isFinite(parsed) && parsed > 0) {
      return Math.round(parsed * 60)
    }
    return activeTask?.effortMinutes || Math.round((Number(activeTask?.estimatedHours) || 2) * 60)
  }, [effortHours, activeTask])

  const plan = useMemo(() => {
    if (!open || !activeTask) return null
    return generateAssignmentStudySuggestions({
      assignment: activeTask,
      effortMinutes: effectiveEffortMinutes,
      existingSessions,
      sleepSettings,
      maxBlockMinutes,
      preferredWindow,
      breakOverrideMinutes: Number(breakOverride),
      maxDailyMinutes,
    })
  }, [
    open,
    activeTask,
    effectiveEffortMinutes,
    existingSessions,
    sleepSettings,
    maxBlockMinutes,
    preferredWindow,
    breakOverride,
    maxDailyMinutes,
  ])

  if (!open) return null

  const pendingSuggestions = (plan?.suggestions || []).filter(
    (s) => !dismissedIds.has(s.tempId) && !acceptedIds.has(s.tempId)
  )

  const totalBar = Math.max(
    1,
    (plan?.alreadyScheduledMinutes || 0) +
      (plan?.suggestedMinutes || 0) +
      (plan?.unscheduledMinutes || 0)
  )

  function handleSelectTask(nextId) {
    setSelectedTaskId(nextId)
    setEffortHours('')
    setDismissedIds(new Set())
    setAcceptedIds(new Set())
  }

  function handleAcceptOne(suggestion) {
    onAcceptSession?.({
      title: suggestion.title,
      date: suggestion.date,
      startTime: suggestion.startTime,
      durationMinutes: suggestion.durationMinutes,
      linkedTaskId: suggestion.linkedTaskId,
      linkedGoalId: '',
    })
    setAcceptedIds((prev) => new Set([...prev, suggestion.tempId]))
  }

  function handleDismissOne(tempId) {
    setDismissedIds((prev) => new Set([...prev, tempId]))
  }

  function handleAcceptRemaining() {
    if (pendingSuggestions.length === 0) return
    onAcceptAll?.(
      pendingSuggestions.map((s) => ({
        title: s.title,
        date: s.date,
        startTime: s.startTime,
        durationMinutes: s.durationMinutes,
        linkedTaskId: s.linkedTaskId,
        linkedGoalId: '',
      }))
    )
    setAcceptedIds((prev) => {
      const next = new Set(prev)
      pendingSuggestions.forEach((s) => next.add(s.tempId))
      return next
    })
  }

  function formatDayHeading(iso) {
    const d = new Date(`${iso}T00:00:00`)
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
  }

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-sched-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="drawer-panel drawer-panel-wide">
        <div className="drawer-header">
          <div>
            <p className="eyebrow">Signature Engine · Non-destructive preview</p>
            <h2 id="smart-sched-title">Intelligent Workload Scheduler</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close scheduler"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {!activeTask ? (
            <div className="sched-empty">
              No pending tasks or assignments with future deadlines found. Add a task in{' '}
              <strong>Academic Work</strong> or publish coursework first.
            </div>
          ) : (
            <>
              <div className="sched-controls">
                <label className="field-label span-2">
                  Target Task or Assignment
                  <select
                    className="field-select"
                    value={activeTask.id}
                    onChange={(e) => handleSelectTask(e.target.value)}
                  >
                    {initialTask && !selectableTasks.some((t) => t.id === initialTask.id) && (
                      <option value={initialTask.id}>
                        {initialTask.title} ({initialTask.deadline || 'No date'})
                      </option>
                    )}
                    {selectableTasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.subjectCode ? `[${t.subjectCode}] ` : ''}
                        {t.title} — Due {t.deadline} ({t.estimatedHours}h)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field-label">
                  Estimated Effort (hrs)
                  <input
                    type="number"
                    min="0.5"
                    max="40"
                    step="0.5"
                    className="field-input tabular-nums"
                    placeholder={String(activeTask.estimatedHours || 2)}
                    value={effortHours}
                    onChange={(e) => {
                      setEffortHours(e.target.value)
                      setDismissedIds(new Set())
                      setAcceptedIds(new Set())
                    }}
                  />
                </label>

                <label className="field-label">
                  Preferred Focus Window
                  <select
                    className="field-select"
                    value={preferredWindow}
                    onChange={(e) => {
                      setPreferredWindow(e.target.value)
                      setDismissedIds(new Set())
                      setAcceptedIds(new Set())
                    }}
                  >
                    <option value="balanced">Balanced (earliest open)</option>
                    <option value="morning">Morning (07:00 – 12:30)</option>
                    <option value="afternoon">Afternoon (12:30 – 18:00)</option>
                    <option value="evening">Evening (17:30 – Bedtime)</option>
                  </select>
                </label>

                <label className="field-label">
                  Max Block Length
                  <select
                    className="field-select"
                    value={maxBlockMinutes}
                    onChange={(e) => {
                      setMaxBlockMinutes(Number(e.target.value))
                      setDismissedIds(new Set())
                      setAcceptedIds(new Set())
                    }}
                  >
                    <option value={45}>45 min sprints</option>
                    <option value={60}>60 min blocks</option>
                    <option value={90}>90 min deep focus</option>
                    <option value={120}>120 min lab block</option>
                  </select>
                </label>

                <label className="field-label">
                  Break Buffer (min)
                  <select
                    className="field-select"
                    value={breakOverride}
                    onChange={(e) => {
                      setBreakOverride(e.target.value)
                      setDismissedIds(new Set())
                      setAcceptedIds(new Set())
                    }}
                  >
                    <option value="0">0 min (back-to-back)</option>
                    <option value="10">10 min buffer</option>
                    <option value="15">15 min buffer</option>
                    <option value="30">30 min recovery</option>
                  </select>
                </label>

                <label className="field-label span-2">
                  Daily Study Cap (existing + suggested): {formatMinutesAsDuration(maxDailyMinutes)}
                  <input
                    type="range"
                    min="90"
                    max="480"
                    step="30"
                    value={maxDailyMinutes}
                    onChange={(e) => {
                      setMaxDailyMinutes(Number(e.target.value))
                      setDismissedIds(new Set())
                      setAcceptedIds(new Set())
                    }}
                  />
                </label>
              </div>

              {plan && (
                <div className="sched-feasibility">
                  <div className="sched-feasibility-top">
                    <strong>
                      Capacity vs. Effort before{' '}
                      <span className="font-mono">{activeTask.deadline || 'deadline'}</span>
                    </strong>
                    <span className="badge badge-primary">
                      {formatMinutesAsDuration(plan.totalAvailableMinutes)} open
                    </span>
                  </div>
                  <div className="sched-meter" aria-hidden="true">
                    <div
                      className="sched-meter-existing"
                      style={{ width: `${(plan.alreadyScheduledMinutes / totalBar) * 100}%` }}
                    />
                    <div
                      className="sched-meter-suggested"
                      style={{ width: `${(plan.suggestedMinutes / totalBar) * 100}%` }}
                    />
                    <div
                      className="sched-meter-gap"
                      style={{ width: `${(plan.unscheduledMinutes / totalBar) * 100}%` }}
                    />
                  </div>
                  <div className="sched-stats-row">
                    <span>
                      <i className="sched-swatch" style={{ background: 'var(--color-info)' }} />
                      Already planned: {formatMinutesAsDuration(plan.alreadyScheduledMinutes)}
                    </span>
                    <span>
                      <i className="sched-swatch" style={{ background: 'var(--color-primary)' }} />
                      Proposed: {formatMinutesAsDuration(plan.suggestedMinutes)}
                    </span>
                    {plan.unscheduledMinutes > 0 && (
                      <span style={{ color: 'var(--color-danger)' }}>
                        <i className="sched-swatch" style={{ background: 'var(--color-danger)' }} />
                        Shortfall: {formatMinutesAsDuration(plan.unscheduledMinutes)}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {plan?.warning && (
                <div className="sched-warning" role="alert">
                  <Icon name="alert" size={16} />
                  <span>{plan.warning}</span>
                </div>
              )}

              {plan?.fullyScheduled ? (
                <div className="sched-empty">
                  This task already has{' '}
                  <strong>{formatMinutesAsDuration(plan.alreadyScheduledMinutes)}</strong> scheduled
                  across your Study Planner, covering the full estimated effort.
                </div>
              ) : pendingSuggestions.length === 0 ? (
                <div className="sched-empty">
                  {acceptedIds.size > 0
                    ? `Accepted ${acceptedIds.size} suggested session${acceptedIds.size === 1 ? '' : 's'} into your Study Planner.`
                    : 'All proposed suggestions were dismissed. Adjust parameters above to recalculate.'}
                </div>
              ) : (
                <div className="sched-list">
                  {pendingSuggestions.map((s) => (
                    <article className="sched-card" key={s.tempId}>
                      <div>
                        <div className="sched-card-date">
                          {formatDayHeading(s.date)} · {formatTimeDisplay(s.startTime)} –{' '}
                          {formatTimeDisplay(getSessionEndTime(s.startTime, s.durationMinutes))}
                        </div>
                        <div className="sched-card-title">{s.title}</div>
                        <div className="sched-card-meta">
                          {formatMinutesAsDuration(s.durationMinutes)} · {s.reason}
                        </div>
                      </div>
                      <div className="sched-card-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleAcceptOne(s)}
                        >
                          <Icon name="check" size={13} />
                          Accept
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleDismissOne(s.tempId)}
                        >
                          Dismiss
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="drawer-footer">
          <span
            style={{
              marginRight: 'auto',
              fontSize: '12px',
              color: 'var(--color-text-muted)',
            }}
          >
            Your schedule stays untouched until you accept.
          </span>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Done
          </button>
          {pendingSuggestions.length > 0 && (
            <button type="button" className="btn btn-primary" onClick={handleAcceptRemaining}>
              <Icon name="sparkles" size={15} />
              Accept all ({pendingSuggestions.length})
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
