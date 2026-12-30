import { supabase } from '../lib/supabase'

// ============================================================================
// DEPARTMENTS
// ============================================================================

export async function fetchDepartments() {
  const { data, error } = await supabase
    .from('departments')
    .select('id, name, code, created_at')
    .order('name', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function createDepartment({ name, code }) {
  const { data, error } = await supabase
    .from('departments')
    .insert({ name: name.trim(), code: code.trim().toUpperCase() })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateDepartment(id, { name, code }) {
  const { data, error } = await supabase
    .from('departments')
    .update({ name: name.trim(), code: code.trim().toUpperCase() })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteDepartment(id) {
  const { error } = await supabase.from('departments').delete().eq('id', id)
  if (error) throw error
}

// ============================================================================
// SUBJECTS
// ============================================================================

export async function fetchSubjects() {
  const { data, error } = await supabase
    .from('subjects')
    .select('id, department_id, name, code, created_at, departments(id, name, code)')
    .order('name', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function createSubject({ department_id, name, code }) {
  const { data, error } = await supabase
    .from('subjects')
    .insert({
      department_id,
      name: name.trim(),
      code: code.trim().toUpperCase(),
    })
    .select('id, department_id, name, code, created_at, departments(id, name, code)')
    .single()
  if (error) throw error
  return data
}

export async function updateSubject(id, { department_id, name, code }) {
  const { data, error } = await supabase
    .from('subjects')
    .update({
      department_id,
      name: name.trim(),
      code: code.trim().toUpperCase(),
    })
    .eq('id', id)
    .select('id, department_id, name, code, created_at, departments(id, name, code)')
    .single()
  if (error) throw error
  return data
}

export async function deleteSubject(id) {
  const { error } = await supabase.from('subjects').delete().eq('id', id)
  if (error) throw error
}

// ============================================================================
// ASSIGNMENTS
// ============================================================================

export async function fetchAssignments() {
  const { data, error } = await supabase
    .from('assignments')
    .select(
      'id, subject_id, title, description, instructions, estimated_effort_minutes, due_at, max_score, is_published, is_archived, attachment_path, published_at, created_at, subjects(id, name, code, department_id, departments(id, name, code))'
    )
    .order('due_at', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function uploadAssignmentAttachment(subjectId, file) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const storagePath = `${subjectId}/${Date.now()}_${safeName}`
  const { error } = await supabase.storage
    .from('assignment-attachments')
    .upload(storagePath, file, { upsert: true })
  if (error) throw error
  return storagePath
}

export async function downloadAssignmentAttachment(attachmentPath) {
  const { data, error } = await supabase.storage
    .from('assignment-attachments')
    .download(attachmentPath)
  if (error) throw error

  const url = URL.createObjectURL(data)
  const a = document.createElement('a')
  a.href = url
  a.download = attachmentPath.split('/').pop() || 'attachment'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export async function createAssignment({
  subject_id,
  title,
  description,
  instructions,
  estimated_effort_minutes,
  due_at,
  max_score,
  is_published,
  attachment_path,
  created_by,
}) {
  const payload = {
    subject_id,
    title: title.trim(),
    description: (description || '').trim(),
    instructions: (instructions || '').trim(),
    estimated_effort_minutes: estimated_effort_minutes
      ? Number(estimated_effort_minutes)
      : null,
    due_at,
    max_score: max_score ? Number(max_score) : null,
    is_published: Boolean(is_published),
    is_archived: false,
    attachment_path: attachment_path || null,
    published_at: is_published ? new Date().toISOString() : null,
    created_by,
  }
  const { data, error } = await supabase
    .from('assignments')
    .insert(payload)
    .select(
      'id, subject_id, title, description, instructions, estimated_effort_minutes, due_at, max_score, is_published, is_archived, attachment_path, published_at, created_at, subjects(id, name, code, department_id, departments(id, name, code))'
    )
    .single()
  if (error) throw error
  return data
}

export async function updateAssignment(
  id,
  {
    subject_id,
    title,
    description,
    instructions,
    estimated_effort_minutes,
    due_at,
    max_score,
    is_published,
    attachment_path,
  }
) {
  const payload = {
    subject_id,
    title: title.trim(),
    description: (description || '').trim(),
    instructions: (instructions || '').trim(),
    estimated_effort_minutes: estimated_effort_minutes
      ? Number(estimated_effort_minutes)
      : null,
    due_at,
    max_score: max_score ? Number(max_score) : null,
    is_published: Boolean(is_published),
    published_at: is_published ? new Date().toISOString() : null,
  }
  if (attachment_path !== undefined) {
    payload.attachment_path = attachment_path
  }
  const { data, error } = await supabase
    .from('assignments')
    .update(payload)
    .eq('id', id)
    .select(
      'id, subject_id, title, description, instructions, estimated_effort_minutes, due_at, max_score, is_published, is_archived, attachment_path, published_at, created_at, subjects(id, name, code, department_id, departments(id, name, code))'
    )
    .single()
  if (error) throw error
  return data
}

export async function togglePublishAssignment(id, nextPublished) {
  const { data, error } = await supabase
    .from('assignments')
    .update({
      is_published: nextPublished,
      published_at: nextPublished ? new Date().toISOString() : null,
    })
    .eq('id', id)
    .select(
      'id, subject_id, title, description, instructions, estimated_effort_minutes, due_at, max_score, is_published, is_archived, attachment_path, published_at, created_at, subjects(id, name, code, department_id, departments(id, name, code))'
    )
    .single()
  if (error) throw error
  return data
}

export async function toggleArchiveAssignment(id, nextArchived) {
  const { data, error } = await supabase
    .from('assignments')
    .update({ is_archived: nextArchived })
    .eq('id', id)
    .select(
      'id, subject_id, title, description, instructions, estimated_effort_minutes, due_at, max_score, is_published, is_archived, attachment_path, published_at, created_at, subjects(id, name, code, department_id, departments(id, name, code))'
    )
    .single()
  if (error) throw error
  return data
}

export async function deleteAssignment(id) {
  const { error } = await supabase.from('assignments').delete().eq('id', id)
  if (error) throw error
}

// ============================================================================
// SUBMISSIONS & STORAGE
// ============================================================================

export async function fetchSubmissionsForAdmin() {
  const { data, error } = await supabase
    .from('submissions')
    .select(
      'id, assignment_id, student_id, document_path, notes, status, submitted_at, updated_at, assignments(id, title, max_score, subjects(name, code)), profiles!submissions_student_id_fkey(id, full_name, email, student_identifier), submission_feedback(id, score, feedback_text, reviewer_id, updated_at)'
    )
    .order('submitted_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function fetchMySubmissions(studentId) {
  const { data, error } = await supabase
    .from('submissions')
    .select(
      'id, assignment_id, student_id, document_path, notes, status, submitted_at, updated_at, assignments(id, title, max_score, due_at, subjects(name, code)), submission_feedback(id, score, feedback_text, updated_at)'
    )
    .eq('student_id', studentId)
    .order('submitted_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function submitStudentAssignment({
  assignmentId,
  studentId,
  file,
  notes,
  existingSubmission,
}) {
  let documentPath = existingSubmission?.document_path || ''

  if (file) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const storagePath = `${studentId}/${assignmentId}/${Date.now()}_${safeName}`

    const { error: uploadError } = await supabase.storage
      .from('submissions')
      .upload(storagePath, file, { upsert: true })
    if (uploadError) throw uploadError

    documentPath = storagePath
  }

  if (!documentPath) {
    throw new Error('Please attach a document to submit.')
  }

  if (existingSubmission) {
    const { data, error } = await supabase
      .from('submissions')
      .update({
        document_path: documentPath,
        notes: (notes || '').trim(),
        status: 'resubmitted',
      })
      .eq('id', existingSubmission.id)
      .select()
      .single()
    if (error) throw error
    return data
  }

  const { data, error } = await supabase
    .from('submissions')
    .insert({
      assignment_id: assignmentId,
      student_id: studentId,
      document_path: documentPath,
      notes: (notes || '').trim(),
      status: 'submitted',
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function downloadSubmissionFile(documentPath) {
  const { data, error } = await supabase.storage
    .from('submissions')
    .download(documentPath)
  if (error) throw error

  const url = URL.createObjectURL(data)
  const a = document.createElement('a')
  a.href = url
  a.download = documentPath.split('/').pop() || 'submission'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

// ============================================================================
// SUBMISSION FEEDBACK (ADMIN)
// ============================================================================

export async function saveSubmissionFeedback({
  submissionId,
  reviewerId,
  score,
  feedbackText,
}) {
  const { data: feedback, error: fbError } = await supabase
    .from('submission_feedback')
    .upsert(
      {
        submission_id: submissionId,
        reviewer_id: reviewerId,
        score: score !== '' && score !== null ? Number(score) : null,
        feedback_text: feedbackText.trim(),
      },
      { onConflict: 'submission_id' }
    )
    .select()
    .single()
  if (fbError) throw fbError

  const { error: subError } = await supabase
    .from('submissions')
    .update({ status: 'graded' })
    .eq('id', submissionId)
  if (subError) throw subError

  return feedback
}

// ============================================================================
// ANNOUNCEMENTS
// ============================================================================

export async function fetchAnnouncements() {
  const { data, error } = await supabase
    .from('announcements')
    .select(
      'id, title, body, department_id, published_at, created_at, departments(id, name, code)'
    )
    .order('published_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function createAnnouncement({
  title,
  body,
  department_id,
  created_by,
}) {
  const { data, error } = await supabase
    .from('announcements')
    .insert({
      title: title.trim(),
      body: body.trim(),
      department_id: department_id || null,
      created_by,
    })
    .select(
      'id, title, body, department_id, published_at, created_at, departments(id, name, code)'
    )
    .single()
  if (error) throw error
  return data
}

export async function updateAnnouncement(id, { title, body, department_id }) {
  const { data, error } = await supabase
    .from('announcements')
    .update({
      title: title.trim(),
      body: body.trim(),
      department_id: department_id || null,
    })
    .eq('id', id)
    .select(
      'id, title, body, department_id, published_at, created_at, departments(id, name, code)'
    )
    .single()
  if (error) throw error
  return data
}

export async function deleteAnnouncement(id) {
  const { error } = await supabase.from('announcements').delete().eq('id', id)
  if (error) throw error
}

// ============================================================================
// ENROLLMENTS & STUDENTS
// ============================================================================

export async function fetchStudents() {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, student_identifier, department_id')
    .eq('role', 'student')
    .order('full_name', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function fetchSubjectEnrollments() {
  const { data, error } = await supabase
    .from('subject_enrollments')
    .select(
      'id, subject_id, student_id, created_at, subjects(id, name, code), profiles!subject_enrollments_student_id_fkey(id, full_name, email, student_identifier)'
    )
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function fetchMyEnrollments(studentId) {
  const { data, error } = await supabase
    .from('subject_enrollments')
    .select(
      'id, subject_id, created_at, subjects(id, name, code, department_id, departments(id, name, code))'
    )
    .eq('student_id', studentId)
  if (error) throw error
  return data ?? []
}

export async function enrollStudentInSubject({ subject_id, student_id }) {
  const { data, error } = await supabase
    .from('subject_enrollments')
    .insert({ subject_id, student_id })
    .select(
      'id, subject_id, student_id, created_at, subjects(id, name, code), profiles!subject_enrollments_student_id_fkey(id, full_name, email, student_identifier)'
    )
    .single()
  if (error) throw error
  return data
}

export async function removeStudentEnrollment(id) {
  const { error } = await supabase
    .from('subject_enrollments')
    .delete()
    .eq('id', id)
  if (error) throw error
}

// ============================================================================
// NOTIFICATIONS
// ============================================================================

export async function fetchMyNotifications(userId) {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, title, message, type, is_read, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function markNotificationRead(id) {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id)
  if (error) throw error
}

export async function fetchNotificationPreferences(userId) {
  const { data, error } = await supabase
    .from('notification_preferences')
    .select('user_id, in_app_enabled, email_enabled, reminder_24h, reminder_3h')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return (
    data ?? {
      user_id: userId,
      in_app_enabled: true,
      email_enabled: false,
      reminder_24h: true,
      reminder_3h: true,
    }
  )
}

export async function upsertNotificationPreferences(prefs) {
  const { data, error } = await supabase
    .from('notification_preferences')
    .upsert(prefs, { onConflict: 'user_id' })
    .select()
    .single()
  if (error) throw error
  return data
}
