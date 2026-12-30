import { useState, useMemo } from 'react'
import { Icon } from '../../components/ui/Icon'
import { usePersonalGoals } from './hooks/usePersonalGoals'
import { useStudySessions } from '../study-planner/hooks/useStudySessions'
import { getWeeklyLoggedHours } from './utils/goalUtils'
import { GoalCard } from './components/GoalCard'
import { GoalModal } from './components/GoalModal'
import { formatHours } from '../../utils/taskAdapter'
import './personalGoals.css'

const FILTER_TABS = [
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'archived', label: 'Archived' },
  { id: 'all', label: 'All' },
]

export function PersonalGoalsPage({
  goalsState,
  sessions: externalSessions,
  onQuickLogGoalSession,
}) {
  const internalGoalsState = usePersonalGoals()
  const {
    goals,
    addGoal,
    updateGoal,
    deleteGoal,
    toggleCompleteGoal,
    toggleArchiveGoal,
  } = goalsState || internalGoalsState

  const { sessions: internalSessions } = useStudySessions()
  const sessions = externalSessions || internalSessions

  const [filter, setFilter] = useState('active')
  const [modalState, setModalState] = useState({
    isOpen: false,
    goal: null,
  })

  const stats = useMemo(() => {
    const active = goals.filter((g) => !g.completed && !g.archived)
    const weeklyTarget = active.reduce((sum, g) => sum + (Number(g.weeklyTargetHours) || 0), 0)
    const weeklyLogged = active.reduce(
      (sum, g) => sum + getWeeklyLoggedHours(g.id, sessions),
      0
    )
    const adherence = weeklyTarget > 0 ? Math.min(100, Math.round((weeklyLogged / weeklyTarget) * 100)) : 0
    return {
      activeCount: active.length,
      completedCount: goals.filter((g) => g.completed && !g.archived).length,
      archivedCount: goals.filter((g) => g.archived).length,
      weeklyTarget,
      weeklyLogged,
      adherence,
    }
  }, [goals, sessions])

  const filteredGoals = useMemo(() => {
    return goals.filter((goal) => {
      if (filter === 'active') return !goal.completed && !goal.archived
      if (filter === 'completed') return goal.completed && !goal.archived
      if (filter === 'archived') return goal.archived
      return true
    })
  }, [goals, filter])

  const openCreateModal = () => setModalState({ isOpen: true, goal: null })
  const openEditModal = (goal) => setModalState({ isOpen: true, goal })
  const closeModal = () => setModalState({ isOpen: false, goal: null })

  const handleSaveGoal = (formData) => {
    if (modalState.goal?.id) {
      updateGoal(modalState.goal.id, formData)
    } else {
      addGoal(formData)
    }
    closeModal()
  }

  const handleDeleteGoal = (id) => {
    deleteGoal(id)
    if (modalState.isOpen && modalState.goal?.id === id) closeModal()
  }

  return (
    <section className="pg-container">
      <header className="page-header is-goals">
        <div className="page-header-copy">
          <p className="eyebrow">Growth beyond coursework</p>
          <h1>Personal Goals</h1>
          <p>
            Dedicate protected weekly hours to engineering skills, reading, or exam mastery. Progress updates automatically from completed linked sessions.
          </p>
        </div>
        <div className="page-header-actions">
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Icon name="plus" size={15} />
            New goal
          </button>
        </div>
      </header>

      <div className="pg-stats-strip">
        <div className="pg-stat">
          <span>Active Goals</span>
          <strong className="font-mono">{stats.activeCount}</strong>
        </div>
        <div className="pg-stat">
          <span>Weekly Target</span>
          <strong className="font-mono">{formatHours(stats.weeklyTarget)}</strong>
        </div>
        <div className="pg-stat">
          <span>Logged This Week</span>
          <strong className="font-mono">{formatHours(stats.weeklyLogged)}</strong>
        </div>
        <div className="pg-stat is-accent">
          <span>Adherence</span>
          <strong className="font-mono">{stats.adherence}%</strong>
        </div>
      </div>

      <div className="pg-tabs" role="tablist" aria-label="Goal status filter">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            className={`pg-tab ${filter === tab.id ? 'is-active' : ''}`}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredGoals.length === 0 ? (
        <div className="pg-empty folio-card">
          <Icon name="goals" size={28} />
          <h3>No goals in this view</h3>
          <p>Create a personal goal or switch filter tabs to inspect completed and archived goals.</p>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Icon name="plus" size={15} />
            Create first goal
          </button>
        </div>
      ) : (
        <div className="pg-grid">
          {filteredGoals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              loggedHours={getWeeklyLoggedHours(goal.id, sessions)}
              onEdit={openEditModal}
              onToggleComplete={toggleCompleteGoal}
              onToggleArchive={toggleArchiveGoal}
              onDelete={handleDeleteGoal}
              onQuickLog={onQuickLogGoalSession}
            />
          ))}
        </div>
      )}

      <GoalModal
        key={modalState.isOpen ? modalState.goal?.id ?? 'new-goal' : 'closed'}
        isOpen={modalState.isOpen}
        initialGoal={modalState.goal}
        onSave={handleSaveGoal}
        onClose={closeModal}
      />
    </section>
  )
}
