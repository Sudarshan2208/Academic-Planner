const STORAGE_KEY = 'academic-planner-tasks'

function getTasksKey(userId) {
  return userId ? `${STORAGE_KEY}:${userId}` : null
}

export function loadTasks(userId) {
  try {
    const key = getTasksKey(userId)
    if (!key) return []
    const savedTasks = localStorage.getItem(key)

    if (!savedTasks) {
      return []
    }

    const parsedTasks = JSON.parse(savedTasks)

    return Array.isArray(parsedTasks) ? parsedTasks : []
  } catch (error) {
    console.error('Unable to load tasks:', error)
    return []
  }
}

export function saveTasks(tasks, userId) {
  try {
    const key = getTasksKey(userId)
    if (!key) return false
    localStorage.setItem(
      key,
      JSON.stringify(tasks)
    )

    return true
  } catch (error) {
    console.error('Unable to save tasks:', error)
    return false
  }
}