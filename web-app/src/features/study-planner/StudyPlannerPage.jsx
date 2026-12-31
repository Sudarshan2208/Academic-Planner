import { useState, useMemo } from 'react'
import { Icon } from '../../components/ui/Icon'
import { useStudySessions } from './hooks/useStudySessions'
import {
  findOverlappingSessionIds,
  getTodayISO,
  getWeekDays,
  parseISODate,
  shiftDate,
} from './utils/sessionUtils'
import { CalendarGrid } from './components/CalendarGrid'
import { SessionModal } from './components/SessionModal'
import {
  sessionConflictsWithCommitment,
  sessionConflictsWithSleep,
} from '../sleep-settings/utils/sleepUtils'
import { formatMinutesAsDuration } from '../../utils/taskAdapter'
import './studyPlanner.css'

export function StudyPlannerPage({
  sessionsState,
  academicTasks = [],
  personalGoals = [],
  sleepSettings = null,
  onOpenScheduler,
}) {
  const internalSessionsState = useStudySessions()
  const {
    sessions,
    addSession,
    updateSession,
    deleteSession,
    toggleCompleteSession,
  } = sessionsState || internalSessionsState

  const [viewMode, setViewMode] = useState('weekly')
  const [anchorDate, setAnchorDate] = useState(getTodayISO)
  const [modalState, setModalState] = useState({
    isOpen: false,
    session: null,
    defaultDate: getTodayISO(),
  })

  const visibleDays = useMemo(() => {
    if (viewMode === 'daily') {
      const d = parseISODate(anchorDate)
      return [
        {
          dateStr: anchorDate,
          weekday: d.toLocaleDateString(undefined, { weekday: 'long' }),
          dayNumber: d.getDate(),
          monthShort: d.toLocaleDateString(undefined, { month: 'short' }),
          fullLabel: d.toLocaleDateString(undefined, {
            weekday: 'long',
            month: 'short',
            day: 'numeric',
          }),
          isToday: anchorDate === getTodayISO(),
        },
      ]
    }
    return getWeekDays(anchorDate)
  }, [viewMode, anchorDate])

  const overlappingIds = useMemo(
    () => findOverlappingSessionIds(sessions),
    [sessions]
  )

  const sleepConflictIds = useMemo(() => {
    if (!sleepSettings) return new Set()
    return new Set(
      sessions
        .filter((s) => sessionConflictsWithSleep(s, sleepSettings))
        .map((s) => s.id)
    )
  }, [sessions, sleepSettings])

  const commitmentConflictIds = useMemo(() => {
    if (!sleepSettings) return new Set()
    return new Set(
      sessions
        .filter((s) => Boolean(sessionConflictsWithCommitment(s, sleepSettings)))
        .map((s) => s.id)
    )
  }, [sessions, sleepSettings])

  const visibleDateSet = useMemo(
    () => new Set(visibleDays.map((d) => d.dateStr)),
    [visibleDays]
  )

  const visibleStats = useMemo(() => {
    const visible = sessions.filter((s) => visibleDateSet.has(s.date))
    const totalMins = visible.reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0)
    const doneMins = visible.reduce(
      (sum, s) => (s.completed ? sum + (Number(s.durationMinutes) || 0) : sum),
      0
    )
    const taskMins = visible.reduce(
      (sum, s) => (s.linkedTaskId ? sum + (Number(s.durationMinutes) || 0) : sum),
      0
    )
    const goalMins = visible.reduce(
      (sum, s) => (s.linkedGoalId ? sum + (Number(s.durationMinutes) || 0) : sum),
      0
    )
    const overlapCount = visible.filter((s) => overlappingIds.has(s.id)).length
    const sleepCount = visible.filter((s) => sleepConflictIds.has(s.id)).length
    const commitmentCount = visible.filter((s) => commitmentConflictIds.has(s.id)).length
    return {
      count: visible.length,
      totalMins,
      doneMins,
      taskMins,
      goalMins,
      overlapCount,
      sleepCount,
      commitmentCount,
    }
  }, [sessions, visibleDateSet, overlappingIds, sleepConflictIds, commitmentConflictIds])

  const rangeLabel = useMemo(() => {
    if (visibleDays.length === 1) return visibleDays[0].fullLabel
    const first = visibleDays[0]
    const last = visibleDays[visibleDays.length - 1]
    return `${first.monthShort} ${first.dayNumber} – ${last.monthShort} ${last.dayNumber}`
  }, [visibleDays])

  const taskMap = useMemo(() => {
    const map = {}
    academicTasks.forEach((t) => {
      map[t.id] = t.title
    })
    return map
  }, [academicTasks])

  const goalMap = useMemo(() => {
    const map = {}
    personalGoals.forEach((g) => {
      map[g.id] = g.title
    })
    return map
  }, [personalGoals])

  const handlePrev = () => setAnchorDate((prev) => shiftDate(prev, viewMode === 'daily' ? -1 : -7))
  const handleNext = () => setAnchorDate((prev) => shiftDate(prev, viewMode === 'daily' ? 1 : 7))
  const handleToday = () => setAnchorDate(getTodayISO())

  const openCreateModal = (dateStr = anchorDate) =>
    setModalState({ isOpen: true, session: null, defaultDate: dateStr })

  const openEditModal = (session) =>
    setModalState({ isOpen: true, session, defaultDate: session.date })

  const closeModal = () =>
    setModalState((prev) => ({ ...prev, isOpen: false, session: null }))

  const handleSaveSession = (formData) => {
    if (modalState.session?.id) {
      updateSession(modalState.session.id, formData)
    } else {
      addSession(formData)
    }
    closeModal()
  }

  const handleDeleteSession = (id) => {
    deleteSession(id)
    if (modalState.isOpen && modalState.session?.id === id) closeModal()
  }

  return (
    <section className="sp-container">
      <header className="page-header is-planner">
        <div className="page-header-copy">
          <p className="eyebrow">Time architecture</p>
          <h1>Study Planner</h1>
          <p>
            Schedule focused blocks linked to assignments and personal goals. Fixed commitments, sleep hours, and overlaps are detected automatically.
          </p>
        </div>
        <div className="page-header-actions">
          {onOpenScheduler && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onOpenScheduler(null)}
            >
              <Icon name="sparkles" size={15} />
              Auto-plan work
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openCreateModal(anchorDate)}
          >
            <Icon name="plus" size={15} />
            New session
          </button>
        </div>
      </header>

      <div className="sp-summary-strip">
        <div className="sp-sum-cell">
          <span>Visible Blocks</span>
          <strong className="font-mono">{visibleStats.count}</strong>
        </div>
        <div className="sp-sum-cell">
          <span>Scheduled</span>
          <strong className="font-mono">{formatMinutesAsDuration(visibleStats.totalMins)}</strong>
        </div>
        <div className="sp-sum-cell">
          <span>Completed</span>
          <strong className="font-mono">{formatMinutesAsDuration(visibleStats.doneMins)}</strong>
        </div>
        <div className="sp-sum-cell">
          <span>Academic Task Time</span>
          <strong className="font-mono">{formatMinutesAsDuration(visibleStats.taskMins)}</strong>
        </div>
        <div className="sp-sum-cell">
          <span>Personal Goal Time</span>
          <strong className="font-mono">{formatMinutesAsDuration(visibleStats.goalMins)}</strong>
        </div>
      </div>

      <div className="sp-toolbar folio-card">
        <div className="sp-nav-group">
          <button type="button" className="btn btn-secondary btn-sm" onClick={handlePrev} aria-label="Previous period">
            <Icon name="chevronLeft" size={15} />
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleToday}>
            Today
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleNext} aria-label="Next period">
            <Icon name="chevronRight" size={15} />
          </button>
          <span className="sp-range-label">{rangeLabel}</span>
        </div>

        <div className="sp-toolbar-right">
          <div className="sp-legend-inline">
            <span><i className="sp-dot is-task" /> Task</span>
            <span><i className="sp-dot is-goal" /> Goal</span>
            <span><i className="sp-dot is-general" /> Focus</span>
          </div>
          <div className="sp-view-toggle" role="group" aria-label="Calendar view mode">
            <button
              type="button"
              className={viewMode === 'daily' ? 'is-active' : ''}
              onClick={() => setViewMode('daily')}
            >
              Day
            </button>
            <button
              type="button"
              className={viewMode === 'weekly' ? 'is-active' : ''}
              onClick={() => setViewMode('weekly')}
            >
              Week
            </button>
          </div>
        </div>
      </div>

      {(visibleStats.overlapCount > 0 ||
        visibleStats.sleepCount > 0 ||
        visibleStats.commitmentCount > 0) && (
        <div className="sp-alerts">
          {visibleStats.overlapCount > 0 && (
            <div className="sp-conflict-banner" role="alert">
              <Icon name="alert" size={15} />
              <span>
                <strong>{visibleStats.overlapCount}</strong> session
                {visibleStats.overlapCount === 1 ? ' overlaps' : 's overlap'} in this view.
              </span>
            </div>
          )}
          {visibleStats.commitmentCount > 0 && (
            <div className="sp-conflict-banner is-sleep" role="alert">
              <Icon name="clock" size={15} />
              <span>
                <strong>{visibleStats.commitmentCount}</strong> session
                {visibleStats.commitmentCount === 1 ? ' conflicts' : 's conflict'} with your fixed commitments (classes / daily blocks).
              </span>
            </div>
          )}
          {visibleStats.sleepCount > 0 && (
            <div className="sp-conflict-banner is-sleep" role="alert">
              <Icon name="moon" size={15} />
              <span>
                <strong>{visibleStats.sleepCount}</strong> session
                {visibleStats.sleepCount === 1 ? ' conflicts' : 's conflict'} with your protected sleep schedule.
              </span>
            </div>
          )}
        </div>
      )}

      <CalendarGrid
        days={visibleDays}
        sessions={sessions}
        viewMode={viewMode}
        overlappingIds={overlappingIds}
        sleepConflictIds={sleepConflictIds}
        commitmentConflictIds={commitmentConflictIds}
        sleepSettings={sleepSettings}
        taskMap={taskMap}
        goalMap={goalMap}
        onAddSessionForDay={openCreateModal}
        onEditSession={openEditModal}
        onDeleteSession={handleDeleteSession}
        onToggleCompleteSession={toggleCompleteSession}
      />

      <SessionModal
        key={
          modalState.isOpen
            ? modalState.session?.id ?? `new-${modalState.defaultDate}`
            : 'closed'
        }
        isOpen={modalState.isOpen}
        initialSession={modalState.session}
        defaultDate={modalState.defaultDate}
        sessions={sessions}
        academicTasks={academicTasks}
        personalGoals={personalGoals}
        sleepSettings={sleepSettings}
        onSave={handleSaveSession}
        onDelete={handleDeleteSession}
        onClose={closeModal}
      />
    </section>
  )
}
