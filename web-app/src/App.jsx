import { useState, useMemo } from 'react'

import Sidebar from './components/layout/Sidebar'
import TopBar from './components/layout/TopBar'
import Dashboard from './components/dashboard/Dashboard'
import AcademicWork from './components/academic-work/AcademicWork'

import { loadTasks, saveTasks } from './storage/taskStorage'

import { StudyPlannerPage } from './features/study-planner/StudyPlannerPage'
import { PersonalGoalsPage } from './features/personal-goals/PersonalGoalsPage'
import { SleepSettingsPage } from './features/sleep-settings/SleepSettingsPage'
import { WorkloadInsightsPage } from './features/workload-insights/WorkloadInsightsPage'

import { usePersonalGoals } from './features/personal-goals/hooks/usePersonalGoals'
import { useStudySessions } from './features/study-planner/hooks/useStudySessions'
import { useSleepSettings } from './features/sleep-settings/hooks/useSleepSettings'

import './App.css'

function App() {
  const [activePage, setActivePage] = useState('Overview')
  const [tasks, setTasks] = useState(loadTasks)

  const goalsState = usePersonalGoals()
  const sessionsState = useStudySessions()
  const sleepState = useSleepSettings()

  const selectableGoals = useMemo(
    () => goalsState.goals.filter((goal) => !goal.archived),
    [goalsState.goals]
  )

  function persistTasks(updatedTasks) {
    setTasks(updatedTasks)

    const saved = saveTasks(updatedTasks)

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

      default:
        return <Dashboard tasks={tasks} />
    }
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
