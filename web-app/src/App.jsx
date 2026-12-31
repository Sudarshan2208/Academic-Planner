import { useEffect, useMemo, useState } from 'react'

import Sidebar from './components/layout/Sidebar'
import TopBar from './components/layout/TopBar'
import Dashboard from './components/dashboard/Dashboard'
import AcademicWork from './components/academic-work/AcademicWork'
import { NotificationDrawer } from './components/ui/NotificationDrawer'
import { CommandPalette } from './components/ui/CommandPalette'

import { loadTasks, saveTasks } from './storage/taskStorage'
import {
  loadLocalAccounts,
  loadNotificationPrefs,
  loadPortalData,
  saveLocalAccounts,
  saveNotificationPrefs,
  savePortalData,
} from './storage/portalStorage'

import { LoginPage } from './features/login/LoginPage'
import { StudentProfilePage } from './features/student-profile/StudentProfilePage'
import { StudyPlannerPage } from './features/study-planner/StudyPlannerPage'
import { SmartSchedulerDrawer } from './features/study-planner/components/SmartSchedulerDrawer'
import { PersonalGoalsPage } from './features/personal-goals/PersonalGoalsPage'
import { SleepSettingsPage } from './features/sleep-settings/SleepSettingsPage'
import { WorkloadInsightsPage } from './features/workload-insights/WorkloadInsightsPage'
import { StudentPortalPage } from './features/academic-management/StudentPortalPage'
import { AdminPortalPage } from './features/academic-management/AdminPortalPage'
import { AdminWorkloadInsightsPage } from './features/academic-management/AdminWorkloadInsightsPage'

import { usePersonalGoals } from './features/personal-goals/hooks/usePersonalGoals'
import { useStudySessions } from './features/study-planner/hooks/useStudySessions'
import { useSleepSettings } from './features/sleep-settings/hooks/useSleepSettings'

import {
  normalizeLocalTask,
  normalizePortalAssignment,
  toISODate,
} from './utils/taskAdapter'

import './components/ui/ui.css'
import './App.css'

function loadStudentProfile() {
  try {
    const saved = localStorage.getItem('academic-planner-student-profile')
    if (!saved) return null
    const profile = JSON.parse(saved)
    return profile && typeof profile === 'object' ? profile : null
  } catch {
    return null
  }
}

function clearAllLocalData() {
  try {
    const keys = [
      'academic-planner-session-v1',
      'academic-planner-accounts-v1',
      'academic-planner-portal-v2',
      'academic-planner-portal-v1',
      'academic-planner-tasks',
      'academic-planner-student-profile',
      'academic-planner-notif-prefs-v1',
      'academic_planner_study_sessions_v1',
      'academic_planner_personal_goals_v1',
      'academic_planner_sleep_settings_v1',
    ]
    keys.forEach((k) => localStorage.removeItem(k))
    sessionStorage.clear()
  } catch {
    // ignore storage errors
  }
}

function loadCurrentSession() {
  try {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      if (params.get('reset') === '1') {
        clearAllLocalData()
        window.history.replaceState({}, '', window.location.pathname)
        return null
      }
      const directView = params.get('view')
      if (directView === 'student' || directView === 'admin') {
        window.history.replaceState({}, '', window.location.pathname)
        const quickAccount = {
          id: directView === 'admin' ? 'preview-admin' : 'preview-student',
          role: directView,
          underAdmin: directView === 'student',
          fullName: directView === 'admin' ? 'Admin' : 'Student',
          email: '',
        }
        saveCurrentSession(quickAccount)
        return quickAccount
      }
    }
    const saved = localStorage.getItem('academic-planner-session-v1')
    if (!saved) return null
    const parsed = JSON.parse(saved)
    return parsed && typeof parsed === 'object' && parsed.role ? parsed : null
  } catch {
    return null
  }
}

function saveCurrentSession(account) {
  try {
    if (!account) {
      localStorage.removeItem('academic-planner-session-v1')
    } else {
      localStorage.setItem('academic-planner-session-v1', JSON.stringify(account))
    }
  } catch {
    // ignore storage errors
  }
}

function App() {
  const [initialSession] = useState(loadCurrentSession)
  const [showLanding, setShowLanding] = useState(!initialSession)
  const [currentAccount, setCurrentAccount] = useState(initialSession)
  const [role, setRole] = useState(initialSession?.role || 'student')
  const [activePage, setActivePage] = useState(
    initialSession?.role === 'admin' ? 'Admin Portal' : 'Overview'
  )
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [schedulerState, setSchedulerState] = useState({ open: false, task: null })
  const [toasts, setToasts] = useState([])

  const [tasks, setTasks] = useState(loadTasks)
  const [studentProfile, setStudentProfile] = useState(loadStudentProfile)
  const [portalData, setPortalData] = useState(loadPortalData)
  const [accounts, setAccounts] = useState(loadLocalAccounts)
  const [notifPrefs, setNotifPrefs] = useState(loadNotificationPrefs)
  const [todayISO] = useState(() => toISODate(new Date()))

  const goalsState = usePersonalGoals()
  const sessionsState = useStudySessions()
  const sleepState = useSleepSettings()

  function pushToast(message, tone = 'success') {
    const id = `${Date.now()}-${Math.random()}`
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3400)
  }

  useEffect(() => {
    function handleKey(event) {
      if (showLanding) return
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [showLanding])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [activePage, showLanding])

  // Keep open browser tabs in sync for invite codes, accounts, and coursework
  useEffect(() => {
    function handleStorageSync(event) {
      if (event.key === 'academic-planner-portal-v2') {
        setPortalData(loadPortalData())
      }
      if (event.key === 'academic-planner-accounts-v1') {
        setAccounts(loadLocalAccounts())
      }
    }
    window.addEventListener('storage', handleStorageSync)
    return () => window.removeEventListener('storage', handleStorageSync)
  }, [])

  function updatePortal(updater) {
    setPortalData((prev) => {
      const fresh = loadPortalData()
      const base = {
        ...prev,
        ...fresh,
      }
      const next = typeof updater === 'function' ? updater(base) : updater
      savePortalData(next)
      return next
    })
  }

  function pushNotification(item) {
    updatePortal((prev) => ({
      ...prev,
      notifications: [
        {
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          read: false,
          created_at: new Date().toISOString(),
          ...item,
        },
        ...prev.notifications,
      ],
    }))
  }

  // Auth & Invite Code Handlers
  function handleCreateInviteCode(entry) {
    updatePortal((prev) => ({
      ...prev,
      inviteCodes: [entry, ...(prev.inviteCodes || [])],
    }))
    pushToast(`Invite code ${entry.code} created.`)
  }

  function handleToggleInviteCode(codeId) {
    updatePortal((prev) => ({
      ...prev,
      inviteCodes: (prev.inviteCodes || []).map((c) =>
        c.id === codeId ? { ...c, active: !c.active } : c
      ),
    }))
    pushToast('Invite code status updated.')
  }

  function handleRegisterAdmin(newAccount) {
    const fresh = loadLocalAccounts()
    const nextAccounts = [...fresh.filter((a) => a.email !== newAccount.email), newAccount]
    setAccounts(nextAccounts)
    saveLocalAccounts(nextAccounts)
    pushToast(`Admin account created for ${newAccount.fullName}.`)
  }

  function handleRegisterStudent(newAccount, matchedCodeId) {
    const fresh = loadLocalAccounts()
    const nextAccounts = [...fresh.filter((a) => a.email !== newAccount.email), newAccount]
    setAccounts(nextAccounts)
    saveLocalAccounts(nextAccounts)

    // Record student inside portal & increment code usage
    updatePortal((prev) => ({
      ...prev,
      students: [
        ...prev.students,
        {
          id: newAccount.id,
          full_name: newAccount.fullName,
          email: newAccount.email,
          student_identifier: newAccount.studentId || '',
          semester: newAccount.semester || '',
        },
      ],
      inviteCodes: matchedCodeId
        ? (prev.inviteCodes || []).map((c) =>
            c.id === matchedCodeId ? { ...c, usedCount: (c.usedCount || 0) + 1 } : c
          )
        : prev.inviteCodes || [],
    }))

    // Sync student profile cleanly from signup input
    const profilePayload = {
      studentName: newAccount.fullName,
      collegeName: newAccount.institution,
      course: newAccount.course,
      semester: newAccount.semester,
      studentId: newAccount.studentId,
      email: newAccount.email,
    }
    setStudentProfile(profilePayload)
    try {
      localStorage.setItem('academic-planner-student-profile', JSON.stringify(profilePayload))
    } catch {
      // ignore storage errors
    }

    // Start newly registered students with a clean empty personal workspace
    setTasks([])
    saveTasks([])
    try {
      localStorage.removeItem('academic_planner_study_sessions_v1')
      localStorage.removeItem('academic_planner_personal_goals_v1')
    } catch {
      // ignore storage errors
    }

    saveCurrentSession(newAccount)
    setCurrentAccount(newAccount)
    setRole('student')
    setActivePage('Overview')
    setShowLanding(false)
    pushToast(
      newAccount.joinCodeUsed
        ? `Welcome, ${newAccount.fullName}. Joined via code ${newAccount.joinCodeUsed}.`
        : `Welcome, ${newAccount.fullName}.`
    )
  }

  function handleLoginSuccess(account) {
    saveCurrentSession(account)
    setCurrentAccount(account)
    setRole(account.role)
    setActivePage(account.role === 'admin' ? 'Admin Portal' : 'Overview')
    setShowLanding(false)
    pushToast(`Signed in as ${account.fullName}.`)
  }

  function handleSignOut() {
    saveCurrentSession(null)
    setCurrentAccount(null)
    setShowLanding(true)
    setMobileNavOpen(false)
  }

  function handleResetLocalData() {
    clearAllLocalData()
    window.location.href = window.location.pathname
  }

  // Task handlers
  function persistTasks(updatedTasks) {
    setTasks(updatedTasks)
    const saved = saveTasks(updatedTasks)
    if (!saved) {
      pushToast('Could not save changes to browser storage.', 'danger')
    }
  }

  function addTask(newTask) {
    persistTasks([...tasks, newTask])
    pushToast(`Added "${newTask.title}".`)
  }

  function updateTask(updatedTask) {
    persistTasks(tasks.map((t) => (t.id === updatedTask.id ? updatedTask : t)))
  }

  function deleteTask(taskId) {
    persistTasks(tasks.filter((t) => t.id !== taskId))
    pushToast('Task removed.', 'warning')
  }

  function toggleTaskComplete(taskId) {
    const target = tasks.find((t) => t.id === taskId)
    if (!target) return
    const nextStatus = target.status === 'Completed' ? 'Pending' : 'Completed'
    updateTask({ ...target, status: nextStatus })
  }

  const currentStudentId = currentAccount?.id || 'local-student'
  const isIndependentStudent =
    role === 'student' &&
    Boolean(currentAccount) &&
    currentAccount.underAdmin === false &&
    !currentAccount.joinCodeUsed

  const canonicalTasks = useMemo(() => {
    const localNorm = tasks.map(normalizeLocalTask)
    if (isIndependentStudent) return localNorm
    const subMap = {}
    portalData.submissions
      .filter((s) => s.student_id === currentStudentId)
      .forEach((s) => {
        subMap[s.assignment_id] = s
      })
    const portalNorm = portalData.assignments
      .filter((a) => a.is_published && !a.is_archived)
      .map((a) => normalizePortalAssignment(a, subMap[a.id] || null))
    return [...localNorm, ...portalNorm]
  }, [tasks, portalData.assignments, portalData.submissions, currentStudentId, isIndependentStudent])

  const selectableGoals = useMemo(
    () => goalsState.goals.filter((g) => !g.archived),
    [goalsState.goals]
  )

  const sidebarCounts = useMemo(() => {
    const submittedIds = new Set(
      portalData.submissions
        .filter((s) => s.student_id === currentStudentId)
        .map((s) => s.assignment_id)
    )
    return {
      pendingTasks: tasks.filter((t) => t.status !== 'Completed').length,
      openAssignments: isIndependentStudent
        ? 0
        : portalData.assignments.filter(
            (a) => a.is_published && !a.is_archived && !submittedIds.has(a.id)
          ).length,
      todaySessions: sessionsState.sessions.filter((s) => s.date === todayISO && !s.completed).length,
      pendingReviews: portalData.submissions.filter((s) => s.status !== 'graded').length,
    }
  }, [tasks, portalData, sessionsState.sessions, todayISO, currentStudentId, isIndependentStudent])

  const unreadCount = useMemo(
    () => portalData.notifications.filter((n) => !n.read).length,
    [portalData.notifications]
  )

  function openScheduler(task = null) {
    setSchedulerState({ open: true, task })
  }

  function handleAcceptScheduledSession(sessionInput) {
    sessionsState.addSession(sessionInput)
    pushToast(`Scheduled "${sessionInput.title}".`)
  }

  function handleAcceptAllScheduled(list) {
    list.forEach((item) => sessionsState.addSession(item))
    pushToast(`Added ${list.length} study session${list.length === 1 ? '' : 's'}.`)
  }

  function handleQuickLogGoalSession(goal) {
    sessionsState.addSession({
      title: `Goal: ${goal.title}`,
      date: todayISO,
      startTime: '17:00',
      durationMinutes: 60,
      linkedTaskId: '',
      linkedGoalId: goal.id,
    })
    pushToast(`Logged 1h session for "${goal.title}".`)
  }

  // Portal Mutations
  function handleSubmitAssignment({ assignmentId, studentId, documentName, notes, existingSubmission }) {
    const asg = portalData.assignments.find((a) => a.id === assignmentId)
    updatePortal((prev) => {
      const nextSubs = existingSubmission
        ? prev.submissions.map((s) =>
            s.id === existingSubmission.id
              ? {
                  ...s,
                  document_name: documentName,
                  notes,
                  status: 'resubmitted',
                  submitted_at: new Date().toISOString(),
                }
              : s
          )
        : [
            {
              id: `sub-${Date.now()}`,
              assignment_id: assignmentId,
              student_id: studentId,
              student_name: currentAccount?.fullName || studentProfile?.studentName || 'Student',
              student_identifier: currentAccount?.studentId || studentProfile?.studentId || '',
              document_name: documentName,
              notes,
              status: 'submitted',
              submitted_at: new Date().toISOString(),
              feedback: null,
            },
            ...prev.submissions,
          ]
      return { ...prev, submissions: nextSubs }
    })
    pushNotification({
      type: 'submission',
      title: `${existingSubmission ? 'Resubmitted' : 'Submitted'}: ${asg?.title || 'Assignment'}`,
      body: `Attached ${documentName}.`,
      targetPage: 'Coursework',
    })
    pushToast(existingSubmission ? 'Work resubmitted.' : 'Work submitted.')
  }

  function handleCreateAssignment(input) {
    const subject = portalData.subjects.find((s) => s.id === input.subject_id)
    const created = {
      id: `asg-${Date.now()}`,
      ...input,
      is_archived: false,
      attachment_name: input.attachment_name || '',
      published_at: input.is_published ? new Date().toISOString() : null,
      subjects: subject || null,
    }
    updatePortal((prev) => ({ ...prev, assignments: [created, ...prev.assignments] }))
    if (input.is_published) {
      pushNotification({
        type: 'assignment',
        title: `New assignment: ${created.title}`,
        body: `${subject?.code || 'Course'} · Due ${created.due_at?.slice(0, 10)}.`,
        targetPage: 'Coursework',
      })
    }
    pushToast(input.is_published ? 'Assignment published.' : 'Draft saved.')
  }

  function handleTogglePublishAssignment(id) {
    updatePortal((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === id
          ? {
              ...a,
              is_published: !a.is_published,
              published_at: !a.is_published ? new Date().toISOString() : null,
            }
          : a
      ),
    }))
  }

  function handleToggleArchiveAssignment(id) {
    updatePortal((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === id ? { ...a, is_archived: !a.is_archived } : a
      ),
    }))
  }

  function handleGradeSubmission(submissionId, score, feedbackText) {
    const sub = portalData.submissions.find((s) => s.id === submissionId)
    const asg = portalData.assignments.find((a) => a.id === sub?.assignment_id)
    updatePortal((prev) => ({
      ...prev,
      submissions: prev.submissions.map((s) =>
        s.id === submissionId
          ? {
              ...s,
              status: 'graded',
              feedback: {
                score,
                feedback_text: feedbackText,
                updated_at: new Date().toISOString(),
              },
            }
          : s
      ),
    }))
    pushNotification({
      type: 'grade',
      title: `Graded: ${asg?.title || 'Assignment'}`,
      body: `Score ${score} / ${asg?.max_score || 100} posted.`,
      targetPage: 'Coursework',
    })
    pushToast('Grade published.')
  }

  function handleCreateAnnouncement(input) {
    const subject = portalData.subjects.find((s) => s.id === input.subject_id)
    const created = {
      id: `ann-${Date.now()}`,
      subject_id: input.subject_id,
      subjectCode: subject?.code || 'NOTICE',
      title: input.title,
      body: input.body,
      author: currentAccount?.fullName || 'Admin',
      pinned: Boolean(input.pinned),
      created_at: new Date().toISOString(),
    }
    updatePortal((prev) => ({ ...prev, announcements: [created, ...prev.announcements] }))
    pushNotification({
      type: 'announcement',
      title: `${created.subjectCode}: ${created.title}`,
      body: created.body,
      targetPage: 'Coursework',
    })
    pushToast('Announcement published.')
  }

  function handleAddSubject(input) {
    const created = {
      id: `subj-${Date.now()}`,
      ...input,
      semester: '',
      schedule: '',
    }
    updatePortal((prev) => ({ ...prev, subjects: [...prev.subjects, created] }))
    pushToast(`Subject ${created.code} added.`)
  }

  function handleDeleteSubject(subjectId) {
    updatePortal((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== subjectId),
      assignments: prev.assignments.filter((a) => a.subject_id !== subjectId),
    }))
    pushToast('Subject slot removed.', 'warning')
  }

  function renderPage() {
    switch (activePage) {
      case 'Overview':
        return (
          <Dashboard
            tasks={tasks}
            canonicalTasks={canonicalTasks}
            studentProfile={studentProfile}
            currentAccount={currentAccount}
            isIndependent={isIndependentStudent}
            sessions={sessionsState.sessions}
            goals={goalsState.goals}
            announcements={isIndependentStudent ? [] : portalData.announcements}
            onNavigate={setActivePage}
            onToggleTaskComplete={toggleTaskComplete}
            onToggleSessionComplete={sessionsState.toggleCompleteSession}
            onOpenScheduler={openScheduler}
          />
        )

      case 'Academic Work':
        return (
          <AcademicWork
            tasks={tasks}
            sessions={sessionsState.sessions}
            onAddTask={addTask}
            onUpdateTask={updateTask}
            onDeleteTask={deleteTask}
            onOpenScheduler={openScheduler}
          />
        )

      case 'Coursework':
        if (isIndependentStudent) {
          return (
            <AcademicWork
              tasks={tasks}
              sessions={sessionsState.sessions}
              onAddTask={addTask}
              onUpdateTask={updateTask}
              onDeleteTask={deleteTask}
              onOpenScheduler={openScheduler}
            />
          )
        }
        return (
          <StudentPortalPage
            portalData={portalData}
            currentAccount={currentAccount}
            onSubmitAssignment={handleSubmitAssignment}
            onOpenScheduler={openScheduler}
          />
        )

      case 'Admin Portal':
        return (
          <AdminPortalPage
            portalData={portalData}
            currentAccount={currentAccount}
            onCreateAssignment={handleCreateAssignment}
            onTogglePublishAssignment={handleTogglePublishAssignment}
            onToggleArchiveAssignment={handleToggleArchiveAssignment}
            onGradeSubmission={handleGradeSubmission}
            onCreateAnnouncement={handleCreateAnnouncement}
            onAddSubject={handleAddSubject}
            onDeleteSubject={handleDeleteSubject}
            onCreateInviteCode={handleCreateInviteCode}
            onToggleInviteCode={handleToggleInviteCode}
          />
        )

      case 'Study planner':
        return (
          <StudyPlannerPage
            sessionsState={sessionsState}
            academicTasks={canonicalTasks}
            personalGoals={selectableGoals}
            sleepSettings={sleepState.sleepSettings}
            onOpenScheduler={openScheduler}
          />
        )

      case 'Personal goals':
        return (
          <PersonalGoalsPage
            goalsState={goalsState}
            sessions={sessionsState.sessions}
            onQuickLogGoalSession={handleQuickLogGoalSession}
          />
        )

      case 'Sleep Settings':
        return (
          <SleepSettingsPage
            sleepState={sleepState}
            sessions={sessionsState.sessions}
          />
        )

      case 'Workload insights':
        if (role === 'admin') {
          return (
            <AdminWorkloadInsightsPage
              portalData={portalData}
              onNavigateToSlots={() => setActivePage('Admin Portal')}
            />
          )
        }
        return (
          <WorkloadInsightsPage
            sessions={sessionsState.sessions}
            goals={goalsState.goals}
            sleepSettings={sleepState.sleepSettings}
            academicTasks={canonicalTasks}
            onOpenScheduler={openScheduler}
          />
        )

      case 'Student Profile':
        return (
          <StudentProfilePage
            onProfileSaved={(p) => {
              setStudentProfile(p)
              pushToast('Profile saved.')
            }}
            tasks={tasks}
            sessions={sessionsState.sessions}
            goals={goalsState.goals}
          />
        )

      default:
        return (
          <Dashboard
            tasks={tasks}
            canonicalTasks={canonicalTasks}
            studentProfile={studentProfile}
            currentAccount={currentAccount}
            sessions={sessionsState.sessions}
            goals={goalsState.goals}
            announcements={portalData.announcements}
            onNavigate={setActivePage}
            onToggleTaskComplete={toggleTaskComplete}
            onToggleSessionComplete={sessionsState.toggleCompleteSession}
            onOpenScheduler={openScheduler}
          />
        )
    }
  }

  if (showLanding) {
    return (
      <>
        <LoginPage
          inviteCodes={portalData.inviteCodes || []}
          accounts={accounts}
          onRegisterAdmin={handleRegisterAdmin}
          onRegisterStudent={handleRegisterStudent}
          onLoginSuccess={handleLoginSuccess}
          onCreateInviteCode={handleCreateInviteCode}
        />
        {toasts.length > 0 && (
          <div className="toast-stack" aria-live="polite">
            {toasts.map((toast) => (
              <div key={toast.id} className={`toast-item is-${toast.tone}`}>
                <span className="toast-dot" aria-hidden="true" />
                <span>{toast.message}</span>
              </div>
            ))}
          </div>
        )}
      </>
    )
  }

  return (
    <div className="app-layout">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        studentProfile={studentProfile}
        currentAccount={currentAccount}
        isIndependent={isIndependentStudent}
        role={role}
        counts={sidebarCounts}
        isOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        onSignOut={handleSignOut}
      />

      <main className="app-main">
        <TopBar
          activePage={activePage}
          studentProfile={studentProfile}
          currentAccount={currentAccount}
          role={role}
          unreadCount={unreadCount}
          onNavigate={setActivePage}
          onOpenNotifications={() => setNotifOpen(true)}
          onOpenCommand={() => setCommandOpen(true)}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onBackToLogin={handleSignOut}
          onResetLocalData={handleResetLocalData}
        />

        <div className="app-content">
          <div className="page-stage" key={activePage}>
            {renderPage()}
          </div>
        </div>
      </main>

      <NotificationDrawer
        open={notifOpen}
        notifications={portalData.notifications}
        prefs={notifPrefs}
        onClose={() => setNotifOpen(false)}
        onNavigate={setActivePage}
        onMarkRead={(id) =>
          updatePortal((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) =>
              n.id === id ? { ...n, read: true } : n
            ),
          }))
        }
        onMarkAllRead={() =>
          updatePortal((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, read: true })),
          }))
        }
        onUpdatePrefs={(next) => {
          setNotifPrefs(next)
          saveNotificationPrefs(next)
        }}
      />

      <CommandPalette
        open={commandOpen}
        role={role}
        isIndependent={isIndependentStudent}
        onClose={() => setCommandOpen(false)}
        onNavigate={setActivePage}
        onOpenScheduler={openScheduler}
        tasks={canonicalTasks}
        assignments={isIndependentStudent ? [] : portalData.assignments}
      />

      <SmartSchedulerDrawer
        key={schedulerState.open ? schedulerState.task?.id || 'sched-open' : 'sched-closed'}
        open={schedulerState.open}
        initialTask={schedulerState.task}
        availableTasks={canonicalTasks}
        existingSessions={sessionsState.sessions}
        sleepSettings={sleepState.sleepSettings}
        onAcceptSession={handleAcceptScheduledSession}
        onAcceptAll={handleAcceptAllScheduled}
        onClose={() => setSchedulerState({ open: false, task: null })}
      />

      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className={`toast-item is-${toast.tone}`}>
              <span className="toast-dot" aria-hidden="true" />
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default App
