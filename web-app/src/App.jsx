import { useState } from 'react'
import Sidebar from './components/layout/Sidebar'
import TopBar from './components/layout/TopBar'
import Dashboard from './components/dashboard/Dashboard'
import AcademicWork from './components/academic-work/AcademicWork'
import { loadTasks, saveTasks } from './storage/taskStorage'
import './App.css'

function App() {
  const [activePage, setActivePage] = useState('Overview')
  const [tasks, setTasks] = useState(loadTasks)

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

  return (
    <div className="app-layout">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="app-main">
        <TopBar activePage={activePage} />

        <div className="app-content">
          {activePage === 'Overview' ? (
            <Dashboard tasks={tasks} />
          ) : activePage === 'Academic Work' ? (
            <AcademicWork
              tasks={tasks}
              onAddTask={addTask}
              onUpdateTask={updateTask}
              onDeleteTask={deleteTask}
            />
          ) : (
            <>
              <h1>{activePage}</h1>
              <p>This section is under development.</p>
            </>
          )}
        </div>
      </main>
    </div>
  )
}

export default App