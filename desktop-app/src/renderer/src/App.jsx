import { useState } from 'react'
import './styles/global.css'
import './App.css'

import Sidebar from './components/layout/Sidebar.jsx'
import TopBar from './components/layout/TopBar.jsx'
import DashboardPage from './features/dashboard/DashboardPage.jsx'
import AcademicWorkPage from './features/academic-work/AcademicWorkPage.jsx'

const placeholderDescriptions = {
  'Study planner':
    'Your weekly schedule will bring academic sessions, personal goals, commitments, and protected sleep together.',
  'Personal goals':
    'Skill-building and personal goals will be planned alongside your academic workload.',
  'Workload insights':
    'See how much work is due, how much time it may take, and whether it fits your available study hours.'
}

function FeaturePlaceholder({ page, onReturn }) {
  return (
    <section className="feature-placeholder">
      <div className="feature-placeholder-label">ACADEMIC-PLANNER</div>
      <h1>{page}</h1>
      <p>{placeholderDescriptions[page]}</p>
      <p>We’ll build this section in its own feature folder, one file at a time.</p>
      <button
        className="dashboard-action"
        type="button"
        onClick={onReturn}
      >
        Return to overview
      </button>
    </section>
  )
}

export default function App() {
  const [activePage, setActivePage] = useState('Overview')

  let pageContent

  if (activePage === 'Overview') {
    pageContent = <DashboardPage onNavigate={setActivePage} />
  } else if (activePage === 'Academic work') {
    pageContent = <AcademicWorkPage />
  } else {
    pageContent = (
      <FeaturePlaceholder
        page={activePage}
        onReturn={() => setActivePage('Overview')}
      />
    )
  }

  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />

      <main className="main-area">
        <TopBar activePage={activePage} />
        <div className="main-content">{pageContent}</div>
      </main>
    </div>
  )
}