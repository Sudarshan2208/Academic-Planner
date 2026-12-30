// Supabase Edge Function: deadline-reminders
// Scheduled via Supabase Cron (e.g., every 30 minutes) to send 24h and 3h deadline reminders.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const REMINDER_FROM_EMAIL = Deno.env.get('REMINDER_REMINDER_FROM_EMAIL') || 'Academic Planner <noreply@example.com>'

async function sendResendEmail(to: string, subject: string, text: string) {
  if (!RESEND_API_KEY) return false
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: REMINDER_FROM_EMAIL, to, subject, text }),
  })
  return res.ok
}

const CRON_SECRET = Deno.env.get('CRON_SECRET')

Deno.serve(async (req) => {
  if (CRON_SECRET && req.headers.get('authorization') !== `Bearer ${CRON_SECRET}`) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
  }
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
  const now = new Date()
  const in25h = new Date(now.getTime() + 25 * 60 * 60 * 1000).toISOString()

  const { data: assignments, error: assignErr } = await supabase
    .from('assignments')
    .select('id, subject_id, title, due_at')
    .eq('is_published', true)
    .eq('is_archived', false)
    .gt('due_at', now.toISOString())
    .lte('due_at', in25h)

  if (assignErr) {
    return new Response(JSON.stringify({ error: assignErr.message }), { status: 500 })
  }

  let createdCount = 0
  let emailedCount = 0

  for (const assignment of assignments ?? []) {
    const hoursLeft = (new Date(assignment.due_at).getTime() - now.getTime()) / (60 * 60 * 1000)
    const windowType =
      hoursLeft > 0 && hoursLeft <= 3.5
        ? '3h'
        : hoursLeft > 23.5 && hoursLeft <= 24.5
          ? '24h'
          : null
    if (!windowType) continue

    const dueEpoch = Math.floor(new Date(assignment.due_at).getTime() / 1000)
    const eventKey = `reminder_${windowType}:${assignment.id}:${dueEpoch}`

    const { data: enrollments } = await supabase
      .from('subject_enrollments')
      .select('student_id, profiles!subject_enrollments_student_id_fkey(email)')
      .eq('subject_id', assignment.subject_id)

    const { data: submissions } = await supabase
      .from('submissions')
      .select('student_id')
      .eq('assignment_id', assignment.id)

    const submittedIds = new Set((submissions ?? []).map((s) => s.student_id))

    for (const enr of enrollments ?? []) {
      if (submittedIds.has(enr.student_id)) continue

      const { data: prefs } = await supabase
        .from('notification_preferences')
        .select('in_app_enabled, email_enabled, reminder_24h, reminder_3h')
        .eq('user_id', enr.student_id)
        .maybeSingle()

      const allowWindow = windowType === '24h' ? (prefs?.reminder_24h ?? true) : (prefs?.reminder_3h ?? true)
      if (!allowWindow) continue

      const title = `Deadline Reminder (${windowType}): ${assignment.title}`
      const message = `"${assignment.title}" is due in less than ${windowType === '24h' ? '24 hours' : '3 hours'}.`

      if (prefs?.in_app_enabled ?? true) {
        const { error: insertErr } = await supabase.from('notifications').insert({
          user_id: enr.student_id,
          title,
          message,
          type: `deadline_${windowType}`,
          related_entity_type: 'assignment',
          related_entity_id: assignment.id,
          event_key: eventKey,
        })
        if (!insertErr) createdCount++
      }

      const studentEmail = (enr.profiles as { email?: string } | null)?.email
      if (prefs?.email_enabled && studentEmail) {
        const { data: existingDelivery } = await supabase
          .from('reminder_email_deliveries')
          .select('id')
          .eq('user_id', enr.student_id)
          .eq('event_key', eventKey)
          .maybeSingle()

        if (!existingDelivery) {
          const sent = await sendResendEmail(studentEmail, title, message)
          if (sent) {
            emailedCount++
            await supabase
              .from('reminder_email_deliveries')
              .insert({ user_id: enr.student_id, event_key: eventKey })
            await supabase
              .from('notifications')
              .update({ email_sent_at: new Date().toISOString() })
              .eq('user_id', enr.student_id)
              .eq('event_key', eventKey)
          }
        }
      }
    }
  }

  return new Response(
    JSON.stringify({ ok: true, createdCount, emailedCount }),
    { headers: { 'Content-Type': 'application/json' } }
  )
})
