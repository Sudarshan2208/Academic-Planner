# Academic-Planner Web App Integration Guide

This document describes the four implemented features in `web-app/src/features/` and how to integrate them into the main application shell, routing, and shared academic task/subject state.

## 1. Feature Folder Structure & Exports

- **Study Planner** (`src/features/study-planner/`)
  - `StudyPlannerPage` (`StudyPlannerPage.jsx`)
  - `useStudySessions` (`hooks/useStudySessions.js`)
  - `sessionUtils` (`utils/sessionUtils.js`)
- **Personal Goals** (`src/features/personal-goals/`)
  - `PersonalGoalsPage` (`PersonalGoalsPage.jsx`)
  - `usePersonalGoals` (`hooks/usePersonalGoals.js`)
  - `goalUtils` (`utils/goalUtils.js`)
- **Sleep Settings** (`src/features/sleep-settings/`)
  - `SleepSettingsPage` (`SleepSettingsPage.jsx`)
  - `useSleepSettings` (`hooks/useSleepSettings.js`)
  - `sleepUtils` (`utils/sleepUtils.js`)
- **Workload Insights** (`src/features/workload-insights/`)
  - `WorkloadInsightsPage` (`WorkloadInsightsPage.jsx`)
  - `insightsUtils` (`utils/insightsUtils.js`)

## 2. Page Props & Callbacks

### `StudyPlannerPage`
- `sessionsState` *(optional)*: `{ sessions, addSession, updateSession, deleteSession, toggleCompleteSession }` from `useStudySessions()`. If omitted, the page uses its own internal `useStudySessions()` instance.
- `academicTasks` *(optional, default `[]`)*: Array of `{ id, title, ... }` from the academic task store.
- `personalGoals` *(optional, default `[]`)*: Array of active (non-archived) `{ id, title, ... }` goals.
- `sleepSettings` *(optional, default `null`)*: Sleep settings object from `useSleepSettings()`.

### `PersonalGoalsPage`
- `goalsState` *(optional)*: `{ goals, addGoal, updateGoal, deleteGoal, toggleCompleteGoal, toggleArchiveGoal }` from `usePersonalGoals()`.
- `sessions` *(optional, default `[]`)*: Array of study sessions from `useStudySessions()` (counts `session.completed === true` only).

### `SleepSettingsPage`
- `sleepState` *(optional)*: `{ sleepSettings, updateSleepSettings, resetSleepSettings }` from `useSleepSettings()`.

### `WorkloadInsightsPage`
- `sessions` *(default `[]`)*: Array of study sessions.
- `goals` *(default `[]`)*: Array of personal goals.
- `sleepSettings` *(default `null`)*: Sleep settings object.
- `academicTasks` *(default `[]`)*: Array of academic tasks (`{ id, title, priority, completed, dueDate }`).

## 3. Shared Data Models & `localStorage` Keys

- **Study Session** (`academic_planner_study_sessions_v1`):
  `{ id, title, date: 'YYYY-MM-DD', startTime: 'HH:MM', durationMinutes: number, linkedTaskId: string, linkedGoalId: string, completed: boolean, createdAt, updatedAt? }`
- **Personal Goal** (`academic_planner_personal_goals_v1`):
  `{ id, title, description, weeklyTargetHours: number, targetDate: 'YYYY-MM-DD' | '', priority: 'low' | 'medium' | 'high', completed: boolean, archived: boolean, createdAt, updatedAt? }`
- **Sleep Settings** (`academic_planner_sleep_settings_v1`):
  `{ weekday: { bedtime: 'HH:MM', wakeTime: 'HH:MM' }, weekend: { bedtime: 'HH:MM', wakeTime: 'HH:MM' }, breakMinutes: number }`

## 4. Connecting Academic Tasks & Subjects

- Pass the shared `academicTasks` array into `StudyPlannerPage` (for linking sessions to tasks via `linkedTaskId`) and `WorkloadInsightsPage` (for surfacing unscheduled high-priority tasks).
- Ensure each task object provides at least `{ id, title, priority, completed, dueDate }`.

## 5. Integrating into Sudarshan's Dashboard & Routing

- Instantiate `useStudySessions()`, `usePersonalGoals()`, and `useSleepSettings()` in the shared top-level app shell (or context provider) so all routes share live state without duplicate `localStorage` reads.
- Mount `StudyPlannerPage`, `PersonalGoalsPage`, `SleepSettingsPage`, and `WorkloadInsightsPage` as routes or sidebar views inside the main shell.
- **Temporary `App.jsx` code:** The `<nav>` tab bar in `src/App.jsx` is a temporary feature switcher for standalone testing and should be replaced by the main sidebar/router.

## 6. Setup, Testing & Known Limitations

```powershell
cd web-app
npm install
npm run dev
npm run build
npm run lint
```

- **Known Limitations:** `npm install`, `npm run build`, and `npm run lint` could not be executed in the sandboxed environment due to no network access (`ENOTFOUND registry.npmjs.org`). Run them locally after `npm install`.
