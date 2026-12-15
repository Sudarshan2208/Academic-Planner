const importanceScore = {
  high: 3,
  medium: 2,
  low: 1
}

function getDueTimestamp(task) {
  return new Date(`${task.dueDate}T${task.dueTime || '23:59'}:00`).getTime()
}

function getDaysUntilDue(task) {
  return (getDueTimestamp(task) - Date.now()) / (1000 * 60 * 60 * 24)
}

export function getOpenAcademicTasks(tasks) {
  return tasks.filter((task) => task.status !== 'completed')
}

export function getEstimatedWorkloadHours(tasks) {
  return getOpenAcademicTasks(tasks).reduce(
    (total, task) => total + Number(task.estimatedHours || 0),
    0
  )
}

export function getTasksDueThisWeek(tasks) {
  const today = new Date()
  const monday = new Date(today)
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  monday.setHours(0, 0, 0, 0)

  const nextMonday = new Date(monday)
  nextMonday.setDate(monday.getDate() + 7)

  return getOpenAcademicTasks(tasks).filter((task) => {
    const due = new Date(`${task.dueDate}T${task.dueTime || '23:59'}:00`)
    return due >= monday && due < nextMonday
  })
}

export function sortAcademicTasks(tasks, sortBy) {
  return [...tasks].sort((first, second) => {
    const dueDifference = getDueTimestamp(first) - getDueTimestamp(second)

    if (sortBy === 'due-date') {
      return dueDifference
    }

    if (sortBy === 'importance') {
      const importanceDifference =
        importanceScore[second.importance] - importanceScore[first.importance]

      return importanceDifference || dueDifference
    }

    const recommendationScore = (task) => {
      const daysLeft = getDaysUntilDue(task)
      const urgency = daysLeft < 0 ? 100 : 20 / Math.max(daysLeft, 0.25)
      const importance = (importanceScore[task.importance] || 1) * 4
      const effort = Number(task.estimatedHours || 0) * 0.5

      return urgency + importance + effort
    }

    return recommendationScore(second) - recommendationScore(first)
  })
}