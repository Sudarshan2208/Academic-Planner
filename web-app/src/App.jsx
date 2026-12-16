import { useState, useMemo } from 'react';
import { StudyPlannerPage } from './features/study-planner/StudyPlannerPage';
import { PersonalGoalsPage } from './features/personal-goals/PersonalGoalsPage';
import { SleepSettingsPage } from './features/sleep-settings/SleepSettingsPage';
import { WorkloadInsightsPage } from './features/workload-insights/WorkloadInsightsPage';
import { usePersonalGoals } from './features/personal-goals/hooks/usePersonalGoals';
import { useStudySessions } from './features/study-planner/hooks/useStudySessions';
import { useSleepSettings } from './features/sleep-settings/hooks/useSleepSettings';

function App() {
  const [activeTab, setActiveTab] = useState('study-planner');
  const goalsState = usePersonalGoals();
  const sessionsState = useStudySessions();
  const sleepState = useSleepSettings();

  const selectableGoals = useMemo(
    () => goalsState.goals.filter((g) => !g.archived),
    [goalsState.goals]
  );

  return (
    <div>
      <nav
        aria-label="Feature switcher"
        style={{
          display: 'flex',
          gap: '0.5rem',
          padding: '0.75rem 1.25rem',
          borderBottom: '1px solid #e5e7eb',
          background: '#f9fafb',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('study-planner')}
          style={{
            padding: '0.45rem 0.9rem',
            borderRadius: '0.45rem',
            border: '1px solid',
            borderColor:
              activeTab === 'study-planner' ? '#2563eb' : '#d1d5db',
            background: activeTab === 'study-planner' ? '#2563eb' : '#ffffff',
            color: activeTab === 'study-planner' ? '#ffffff' : '#374151',
            fontWeight: 600,
            fontSize: '0.875rem',
            cursor: 'pointer',
          }}
        >
          Study Planner
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('personal-goals')}
          style={{
            padding: '0.45rem 0.9rem',
            borderRadius: '0.45rem',
            border: '1px solid',
            borderColor:
              activeTab === 'personal-goals' ? '#2563eb' : '#d1d5db',
            background: activeTab === 'personal-goals' ? '#2563eb' : '#ffffff',
            color: activeTab === 'personal-goals' ? '#ffffff' : '#374151',
            fontWeight: 600,
            fontSize: '0.875rem',
            cursor: 'pointer',
          }}
        >
          Personal Goals
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('sleep-settings')}
          style={{
            padding: '0.45rem 0.9rem',
            borderRadius: '0.45rem',
            border: '1px solid',
            borderColor:
              activeTab === 'sleep-settings' ? '#2563eb' : '#d1d5db',
            background: activeTab === 'sleep-settings' ? '#2563eb' : '#ffffff',
            color: activeTab === 'sleep-settings' ? '#ffffff' : '#374151',
            fontWeight: 600,
            fontSize: '0.875rem',
            cursor: 'pointer',
          }}
        >
          Sleep Settings
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('workload-insights')}
          style={{
            padding: '0.45rem 0.9rem',
            borderRadius: '0.45rem',
            border: '1px solid',
            borderColor:
              activeTab === 'workload-insights' ? '#2563eb' : '#d1d5db',
            background:
              activeTab === 'workload-insights' ? '#2563eb' : '#ffffff',
            color: activeTab === 'workload-insights' ? '#ffffff' : '#374151',
            fontWeight: 600,
            fontSize: '0.875rem',
            cursor: 'pointer',
          }}
        >
          Workload Insights
        </button>
      </nav>

      {activeTab === 'study-planner' && (
        <StudyPlannerPage
          sessionsState={sessionsState}
          personalGoals={selectableGoals}
          sleepSettings={sleepState.sleepSettings}
        />
      )}
      {activeTab === 'personal-goals' && (
        <PersonalGoalsPage
          goalsState={goalsState}
          sessions={sessionsState.sessions}
        />
      )}
      {activeTab === 'sleep-settings' && (
        <SleepSettingsPage sleepState={sleepState} />
      )}
      {activeTab === 'workload-insights' && (
        <WorkloadInsightsPage
          sessions={sessionsState.sessions}
          goals={goalsState.goals}
          sleepSettings={sleepState.sleepSettings}
        />
      )}
    </div>
  );
}

export default App;
