import { useState, useMemo } from 'react';
import { useStudySessions } from './hooks/useStudySessions';
import {
  findOverlappingSessionIds,
  getTodayISO,
  getWeekDays,
  parseISODate,
  shiftDate,
} from './utils/sessionUtils';
import { CalendarGrid } from './components/CalendarGrid';
import { SessionModal } from './components/SessionModal';
import { sessionConflictsWithSleep } from '../sleep-settings/utils/sleepUtils';
import './studyPlanner.css';

export function StudyPlannerPage({
  sessionsState,
  academicTasks = [],
  personalGoals = [],
  sleepSettings = null,
}) {
  const internalSessionsState = useStudySessions();
  const {
    sessions,
    addSession,
    updateSession,
    deleteSession,
    toggleCompleteSession,
  } = sessionsState || internalSessionsState;

  const [viewMode, setViewMode] = useState('weekly');
  const [anchorDate, setAnchorDate] = useState(getTodayISO);
  const [modalState, setModalState] = useState({
    isOpen: false,
    session: null,
    defaultDate: getTodayISO(),
  });

  const visibleDays = useMemo(() => {
    if (viewMode === 'daily') {
      const d = parseISODate(anchorDate);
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
      ];
    }
    return getWeekDays(anchorDate);
  }, [viewMode, anchorDate]);

  const overlappingIds = useMemo(
    () => findOverlappingSessionIds(sessions),
    [sessions]
  );

  const sleepConflictIds = useMemo(() => {
    if (!sleepSettings) return new Set();
    return new Set(
      sessions
        .filter((s) => sessionConflictsWithSleep(s, sleepSettings))
        .map((s) => s.id)
    );
  }, [sessions, sleepSettings]);

  const visibleDateSet = useMemo(
    () => new Set(visibleDays.map((d) => d.dateStr)),
    [visibleDays]
  );

  const visibleOverlapCount = useMemo(
    () =>
      sessions.filter(
        (s) => visibleDateSet.has(s.date) && overlappingIds.has(s.id)
      ).length,
    [sessions, visibleDateSet, overlappingIds]
  );

  const visibleSleepConflictCount = useMemo(
    () =>
      sessions.filter(
        (s) => visibleDateSet.has(s.date) && sleepConflictIds.has(s.id)
      ).length,
    [sessions, visibleDateSet, sleepConflictIds]
  );

  const rangeLabel = useMemo(() => {
    if (visibleDays.length === 1) {
      return visibleDays[0].fullLabel;
    }
    const first = visibleDays[0];
    const last = visibleDays[visibleDays.length - 1];
    return `${first.monthShort} ${first.dayNumber} – ${last.monthShort} ${last.dayNumber}`;
  }, [visibleDays]);

  const handlePrev = () => {
    setAnchorDate((prev) => shiftDate(prev, viewMode === 'daily' ? -1 : -7));
  };

  const handleNext = () => {
    setAnchorDate((prev) => shiftDate(prev, viewMode === 'daily' ? 1 : 7));
  };

  const handleToday = () => {
    setAnchorDate(getTodayISO());
  };

  const openCreateModal = (dateStr = anchorDate) => {
    setModalState({
      isOpen: true,
      session: null,
      defaultDate: dateStr,
    });
  };

  const openEditModal = (session) => {
    setModalState({
      isOpen: true,
      session,
      defaultDate: session.date,
    });
  };

  const closeModal = () => {
    setModalState((prev) => ({ ...prev, isOpen: false, session: null }));
  };

  const handleSaveSession = (formData) => {
    if (modalState.session?.id) {
      updateSession(modalState.session.id, formData);
    } else {
      addSession(formData);
    }
    closeModal();
  };

  const handleDeleteSession = (id) => {
    deleteSession(id);
    if (modalState.isOpen && modalState.session?.id === id) {
      closeModal();
    }
  };

  return (
    <main className="sp-container">
      <header className="sp-header">
        <div>
          <h1 className="sp-title">Study Planner</h1>
          <p className="sp-subtitle">
            Schedule focused study blocks and spot time conflicts early.
          </p>
        </div>

        <button
          type="button"
          className="sp-btn sp-btn-primary"
          onClick={() => openCreateModal(anchorDate)}
        >
          + New Study Session
        </button>
      </header>

      <section className="sp-toolbar" aria-label="Calendar controls">
        <div className="sp-nav-group">
          <button
            type="button"
            className="sp-btn sp-btn-secondary"
            onClick={handlePrev}
            aria-label={viewMode === 'daily' ? 'Previous day' : 'Previous week'}
          >
            ←
          </button>
          <button
            type="button"
            className="sp-btn sp-btn-secondary"
            onClick={handleToday}
          >
            Today
          </button>
          <button
            type="button"
            className="sp-btn sp-btn-secondary"
            onClick={handleNext}
            aria-label={viewMode === 'daily' ? 'Next day' : 'Next week'}
          >
            →
          </button>
          <span className="sp-range-label">{rangeLabel}</span>
        </div>

        <div className="sp-view-toggle" role="group" aria-label="Calendar view">
          <button
            type="button"
            className={`sp-toggle-btn ${viewMode === 'weekly' ? 'is-active' : ''}`}
            onClick={() => setViewMode('weekly')}
          >
            Weekly
          </button>
          <button
            type="button"
            className={`sp-toggle-btn ${viewMode === 'daily' ? 'is-active' : ''}`}
            onClick={() => setViewMode('daily')}
          >
            Daily
          </button>
        </div>
      </section>

      {visibleOverlapCount > 0 && (
        <div className="sp-banner-warning" role="alert">
          <strong>Schedule Conflict:</strong> {visibleOverlapCount} study{' '}
          {visibleOverlapCount === 1 ? 'session overlaps' : 'sessions overlap'}{' '}
          in this {viewMode === 'daily' ? 'day' : 'week'}. Click a highlighted
          session to adjust its time.
        </div>
      )}

      {visibleSleepConflictCount > 0 && (
        <div className="sp-banner-warning" role="alert">
          <strong>Sleep Conflict:</strong> {visibleSleepConflictCount} study{' '}
          {visibleSleepConflictCount === 1
            ? 'session conflicts'
            : 'sessions conflict'}{' '}
          with your protected sleep hours. Click a highlighted session to
          reschedule.
        </div>
      )}

      {sessions.length === 0 && (
        <div className="sp-empty-banner">
          <p>
            No study sessions planned yet. Click{' '}
            <strong>+ New Study Session</strong> or <strong>+ Add</strong> on any
            day to get started.
          </p>
        </div>
      )}

      <CalendarGrid
        viewMode={viewMode}
        days={visibleDays}
        sessions={sessions}
        overlappingIds={overlappingIds}
        sleepConflictIds={sleepConflictIds}
        academicTasks={academicTasks}
        personalGoals={personalGoals}
        onAddForDate={openCreateModal}
        onEditSession={openEditModal}
        onDeleteSession={handleDeleteSession}
        onToggleCompleteSession={toggleCompleteSession}
      />

      {modalState.isOpen && (
        <SessionModal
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
      )}
    </main>
  );
}
