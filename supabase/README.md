# Academic Planner — Supabase Backend

## Schema Overview

The initial migration (`supabase/migrations/20261229000000_initial_schema.sql`) defines 11 tables:

- **`departments`**: Academic departments (`id`, `name`, `code`).
- **`profiles`**: Linked 1:1 to `auth.users(id)` with `role` (`'admin'` | `'student'`), `department_id`, and `student_identifier`.
- **`subjects`**: Courses/subjects belonging to a `department_id`.
- **`assignments`**: Admin-created assignments linked to `subjects(id)`.
- **`submissions`**: Student assignment submissions (`assignment_id`, `student_id`, `document_path`, `status`).
- **`submission_feedback`**: Admin feedback and optional score linked 1:1 to `submissions(id)`.
- **`announcements`**: Admin-published announcements (global or scoped to `department_id`).
- **`personal_goals`**: Student personal goals (`user_id`, `weekly_target_hours`, `priority`, `completed`, `archived`).
- **`study_sessions`**: Student study sessions (`user_id`, `date`, `start_time`, `duration_minutes`, optional `linked_assignment_id` & `linked_goal_id`).
- **`sleep_settings`**: Student sleep & break preferences (`user_id`, weekday/weekend bedtime & wake_time, `break_minutes`).
- **`notifications`**: User notifications (`user_id`, `title`, `message`, `type`, `is_read`).

## Security & RLS

- **Auto-profile creation**: `handle_new_user()` trigger on `auth.users` creates a `profiles` row with `role = 'student'` on signup.
- **Role escalation protection**: `prevent_role_escalation()` trigger blocks any authenticated client from modifying `profiles.role`. Admin promotion must be done in the Supabase SQL Editor or via `service_role`.
- **Row Level Security**: Enabled on all 11 tables. Students can only access their own productivity records, notifications, submissions, and feedback on their own submissions. Admin operations are gated by `public.is_admin()`.

## Applying the Migration

1. Open your Supabase Dashboard → **SQL Editor**.
2. Paste and run `supabase/migrations/20261229000000_initial_schema.sql` (or push via Supabase CLI `supabase db push` if linked).
3. To promote an initial Admin user, run in the SQL Editor:
   ```sql
   UPDATE public.profiles
   SET role = 'admin'
   WHERE email = 'your-admin-email@example.com';
   ```
