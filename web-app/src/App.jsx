import { useState, useMemo, useEffect } from 'react'

import { useAuth } from './hooks/useAuth'
import AuthPage from './components/auth/AuthPage'

import Sidebar from './components/layout/Sidebar'
import TopBar from './components/layout/TopBar'
import Dashboard from './components/dashboard/Dashboard'
import AcademicWork from './components/academic-work/AcademicWork'

import { loadTasks, saveTasks } from './storage/taskStorage'

import { StudyPlannerPage } from './features/study-planner/StudyPlannerPage'
import { PersonalGoalsPage } from './features/personal-goals/PersonalGoalsPage'
import { SleepSettingsPage } from './features/sleep-settings/SleepSettingsPage'
import { WorkloadInsightsPage } from './features/workload-insights/WorkloadInsightsPage'
import { AdminPortalPage } from './features/academic-management/AdminPortalPage'
import { StudentPortalPage } from './features/academic-management/StudentPortalPage'

import { usePersonalGoals } from './features/personal-goals/hooks/usePersonalGoals'
import { useStudySessions } from './features/study-planner/hooks/useStudySessions'
import { useSleepSettings } from './features/sleep-settings/hooks/useSleepSettings'

import './App.css'

function App() {
  const { user, profile, role, isAdmin, isStudent, loading, authError, signOut } = useAuth()
  const userId = user?.id ?? null
  const [activePage, setActivePage] = useState('Overview')
  const [tasks, setTasks] = useState(() => loadTasks(userId))

  useEffect(() => {
    setTasks(loadTasks(userId))
  }, [userId])

  const goalsState = usePersonalGoals(userId)
  const sessionsState = useStudySessions(userId)
  const sleepState = useSleepSettings(userId)

  const selectableGoals = useMemo(
    () => goalsState.goals.filter((goal) => !goal.archived),
    [goalsState.goals]
  )

  function persistTasks(updatedTasks) {
    setTasks(updatedTasks)

    const saved = saveTasks(updatedTasks, userId)

    if (!saved) {
      window.alert(
        'Your changes could not be saved in the browser. They may disappear after refreshing.'
      )
    }
  }

  function addTask(newTask) {
    persistTasks([...tasks, newTask])
  }

  function updateTask(updatedTask) {
    const updatedTasks = tasks.map((task) =>
      task.id === updatedTask.id ? updatedTask : task
    )

    persistTasks(updatedTasks)
  }

  function deleteTask(taskId) {
    const updatedTasks = tasks.filter(
      (task) => task.id !== taskId
    )

    persistTasks(updatedTasks)
  }

  function renderPage() {
    switch (activePage) {
      case 'Overview':
        return <Dashboard tasks={tasks} />

      case 'Academic Work':
        return (
          <AcademicWork
            tasks={tasks}
            onAddTask={addTask}
            onUpdateTask={updateTask}
            onDeleteTask={deleteTask}
          />
        )

      case 'Study planner':
        return (
          <StudyPlannerPage
            sessionsState={sessionsState}
            personalGoals={selectableGoals}
            sleepSettings={sleepState.sleepSettings}
          />
        )

      case 'Personal goals':
        return (
          <PersonalGoalsPage
            goalsState={goalsState}
            sessions={sessionsState.sessions}
          />
        )

      case 'Sleep Settings':
        return (
          <SleepSettingsPage
            sleepState={sleepState}
          />
        )

      case 'Workload insights':
        return (
          <WorkloadInsightsPage
            sessions={sessionsState.sessions}
            goals={goalsState.goals}
            sleepSettings={sleepState.sleepSettings}
          />
        )

      case 'Coursework':
        return isStudent ? (
          <StudentPortalPage
            sessionsState={sessionsState}
            sleepSettings={sleepState.sleepSettings}
          />
        ) : (
          <Dashboard tasks={tasks} />
        )

      case 'Admin Portal':
        return isAdmin ? <AdminPortalPage /> : <Dashboard tasks={tasks} />

      default:
        return <Dashboard tasks={tasks} />
    }
  }

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--color-canvas)',
          color: 'var(--color-text-secondary)',
          fontSize: '0.95rem',
        }}
      >
        Loading your workspace...
      </div>
    )
  }

  if (!user) {
    return <AuthPage />
  }

  if (!profile || !role) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          backgroundColor: 'var(--color-canvas)',
          color: 'var(--color-text)',
          padding: '24px',
          textAlign: 'center',
        }}
      >
        <p style={{ margin: 0, color: 'var(--color-danger)' }}>
          {authError || 'Unable to load your user profile.'}
        </p>
        <button type="button" onClick={signOut}>
          Sign out
        </button>
      </div>
    )
  }

  return (
    <div className="app-layout">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="app-main">
        <TopBar activePage={activePage} />

        <div className="app-content">
          <div style={{ marginBottom: '16px' }}>
            <button
              type="button"
              onClick={() => setActivePage('Sleep Settings')}
            >
              Sleep Settings
            </button>
          </div>

          {renderPage()}
        </div>
      </main>
    </div>
  )
}

export default App
