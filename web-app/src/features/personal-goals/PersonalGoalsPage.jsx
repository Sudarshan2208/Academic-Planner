import { useState, useMemo } from 'react';
import { usePersonalGoals } from './hooks/usePersonalGoals';
import { useStudySessions } from '../study-planner/hooks/useStudySessions';
import { getWeeklyLoggedHours } from './utils/goalUtils';
import { GoalCard } from './components/GoalCard';
import { GoalModal } from './components/GoalModal';
import './personalGoals.css';

const FILTER_TABS = [
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'archived', label: 'Archived' },
  { id: 'all', label: 'All' },
];

export function PersonalGoalsPage({ goalsState, sessions: externalSessions }) {
  const internalGoalsState = usePersonalGoals();
  const {
    goals,
    addGoal,
    updateGoal,
    deleteGoal,
    toggleCompleteGoal,
    toggleArchiveGoal,
  } = goalsState || internalGoalsState;

  const { sessions: internalSessions } = useStudySessions();
  const sessions = externalSessions || internalSessions;

  const [filter, setFilter] = useState('active');
  const [modalState, setModalState] = useState({
    isOpen: false,
    goal: null,
  });

  const filteredGoals = useMemo(() => {
    return goals.filter((goal) => {
      if (filter === 'active') return !goal.completed && !goal.archived;
      if (filter === 'completed') return goal.completed && !goal.archived;
      if (filter === 'archived') return goal.archived;
      return true;
    });
  }, [goals, filter]);

  const openCreateModal = () => {
    setModalState({ isOpen: true, goal: null });
  };

  const openEditModal = (goal) => {
    setModalState({ isOpen: true, goal });
  };

  const closeModal = () => {
    setModalState({ isOpen: false, goal: null });
  };

  const handleSaveGoal = (formData) => {
    if (modalState.goal?.id) {
      updateGoal(modalState.goal.id, formData);
    } else {
      addGoal(formData);
    }
    closeModal();
  };

  const handleDeleteGoal = (id) => {
    deleteGoal(id);
    if (modalState.isOpen && modalState.goal?.id === id) {
      closeModal();
    }
  };

  return (
    <main className="pg-container">
      <header className="pg-header">
        <div>
          <h1 className="pg-title">Personal Goals</h1>
          <p className="pg-subtitle">
            Set weekly study targets and track progress from linked study
            sessions.
          </p>
        </div>

        <button
          type="button"
          className="pg-btn pg-btn-primary"
          onClick={openCreateModal}
        >
          + New Goal
        </button>
      </header>

      <div className="pg-toolbar" role="tablist" aria-label="Goal filters">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            className={`pg-tab-btn ${filter === tab.id ? 'is-active' : ''}`}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredGoals.length === 0 ? (
        <div className="pg-empty-state">
          <p>
            {goals.length === 0
              ? 'No personal goals yet. Click "+ New Goal" to create your first study goal.'
              : `No ${filter} goals found.`}
          </p>
        </div>
      ) : (
        <section className="pg-grid" aria-label="Personal goals list">
          {filteredGoals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              loggedHours={getWeeklyLoggedHours(goal.id, sessions)}
              onEdit={openEditModal}
              onToggleComplete={toggleCompleteGoal}
              onToggleArchive={toggleArchiveGoal}
              onDelete={handleDeleteGoal}
            />
          ))}
        </section>
      )}

      {modalState.isOpen && (
        <GoalModal
          isOpen={modalState.isOpen}
          initialGoal={modalState.goal}
          onSave={handleSaveGoal}
          onDelete={handleDeleteGoal}
          onClose={closeModal}
        />
      )}
    </main>
  );
}
