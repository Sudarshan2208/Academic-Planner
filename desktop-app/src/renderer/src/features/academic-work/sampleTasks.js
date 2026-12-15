function dateAfter(daysFromToday) {
  const date = new Date()
  date.setDate(date.getDate() + daysFromToday)

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export const sampleAcademicTasks = [
  {
    id: 'sample-task-1',
    title: 'Lab report: indexing and queries',
    subject: 'Database Systems',
    type: 'Lab work',
    dueDate: dateAfter(1),
    dueTime: '23:59',
    estimatedHours: 2.5,
    importance: 'high',
    reminder: 'day-before',
    notes: 'Include query screenshots.',
    status: 'pending'
  },
  {
    id: 'sample-task-2',
    title: 'Cellular respiration review',
    subject: 'Biology',
    type: 'Exam preparation',
    dueDate: dateAfter(3),
    dueTime: '09:00',
    estimatedHours: 1.5,
    importance: 'medium',
    reminder: 'hour-before',
    notes: '',
    status: 'in-progress'
  },
  {
    id: 'sample-task-3',
    title: 'Project draft and references',
    subject: 'Design Studio',
    type: 'Project',
    dueDate: dateAfter(5),
    dueTime: '17:00',
    estimatedHours: 4,
    importance: 'high',
    reminder: 'day-before',
    notes: 'Prepare a draft for feedback.',
    status: 'pending'
  }
]