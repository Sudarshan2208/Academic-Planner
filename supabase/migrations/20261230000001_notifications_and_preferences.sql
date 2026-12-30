-- Extend notifications for deduplication, email tracking, preferences, and automated triggers

-- ============================================================================
-- 1. EXTEND NOTIFICATIONS TABLE
-- ============================================================================

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS event_key TEXT,
  ADD COLUMN IF NOT EXISTS email_sent_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_user_event_key
  ON public.notifications(user_id, event_key)
  WHERE event_key IS NOT NULL;

-- ============================================================================
-- 2. NOTIFICATION PREFERENCES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  in_app_enabled BOOLEAN NOT NULL DEFAULT true,
  email_enabled BOOLEAN NOT NULL DEFAULT false,
  reminder_24h BOOLEAN NOT NULL DEFAULT true,
  reminder_3h BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own notification preferences" ON public.notification_preferences;
CREATE POLICY "Users can manage own notification preferences"
  ON public.notification_preferences FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_preferences TO authenticated;

DROP TRIGGER IF EXISTS update_notification_preferences_updated_at ON public.notification_preferences;
CREATE TRIGGER update_notification_preferences_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 3. AUTOMATED IN-APP NOTIFICATION TRIGGERS
-- ============================================================================

-- Notify enrolled students when an assignment is published
CREATE OR REPLACE FUNCTION public.notify_on_assignment_published()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_published = true AND NEW.is_archived = false AND (
    TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.is_published = false)
  ) THEN
    INSERT INTO public.notifications (user_id, title, message, type, related_entity_type, related_entity_id, event_key)
    SELECT
      se.student_id,
      'New Assignment: ' || NEW.title,
      'A new assignment has been published. Due: ' || to_char(NEW.due_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI UTC'),
      'assignment_published',
      'assignment',
      NEW.id,
      'assignment_published:' || NEW.id
    FROM public.subject_enrollments se
    LEFT JOIN public.notification_preferences np ON np.user_id = se.student_id
    WHERE se.subject_id = NEW.subject_id
      AND COALESCE(np.in_app_enabled, true) = true
    ON CONFLICT (user_id, event_key) WHERE event_key IS NOT NULL DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_assignment_published ON public.assignments;
CREATE TRIGGER trg_notify_assignment_published
  AFTER INSERT OR UPDATE ON public.assignments
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_assignment_published();

-- Notify student on submission confirmation
CREATE OR REPLACE FUNCTION public.notify_on_submission_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_title TEXT;
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.notification_preferences np
    WHERE np.user_id = NEW.student_id AND np.in_app_enabled = false
  ) THEN
    RETURN NEW;
  END IF;

  SELECT title INTO v_title FROM public.assignments WHERE id = NEW.assignment_id;
  INSERT INTO public.notifications (user_id, title, message, type, related_entity_type, related_entity_id, event_key)
  VALUES (
    NEW.student_id,
    'Submission Confirmed',
    'Your submission for "' || COALESCE(v_title, 'Assignment') || '" has been received.',
    'submission_confirmed',
    'submission',
    NEW.id,
    'submission_confirmed:' || NEW.id || ':' || extract(epoch FROM NEW.submitted_at)::bigint
  )
  ON CONFLICT (user_id, event_key) WHERE event_key IS NOT NULL DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_submission_created ON public.submissions;
CREATE TRIGGER trg_notify_submission_created
  AFTER INSERT ON public.submissions
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_submission_created();

-- Notify student when graded / feedback is added
CREATE OR REPLACE FUNCTION public.notify_on_submission_graded()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_id UUID;
  v_title TEXT;
BEGIN
  SELECT s.student_id, a.title
  INTO v_student_id, v_title
  FROM public.submissions s
  JOIN public.assignments a ON a.id = s.assignment_id
  WHERE s.id = NEW.submission_id;

  IF v_student_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.notification_preferences np
    WHERE np.user_id = v_student_id AND np.in_app_enabled = false
  ) THEN
    INSERT INTO public.notifications (user_id, title, message, type, related_entity_type, related_entity_id, event_key)
    VALUES (
      v_student_id,
      'Assignment Graded: ' || COALESCE(v_title, 'Assignment'),
      'Your submission has been reviewed. Score: ' || COALESCE(NEW.score::text, 'N/A'),
      'submission_graded',
      'submission',
      NEW.submission_id,
      'submission_graded:' || NEW.submission_id || ':' || extract(epoch FROM NEW.updated_at)::bigint
    )
    ON CONFLICT (user_id, event_key) WHERE event_key IS NOT NULL DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_submission_graded ON public.submission_feedback;
CREATE TRIGGER trg_notify_submission_graded
  AFTER INSERT OR UPDATE ON public.submission_feedback
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_submission_graded();

-- Notify relevant students when an announcement is published
CREATE OR REPLACE FUNCTION public.notify_on_announcement_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (user_id, title, message, type, related_entity_type, related_entity_id, event_key)
  SELECT
    p.id,
    'Announcement: ' || NEW.title,
    left(NEW.body, 200),
    'announcement',
    'announcement',
    NEW.id,
    'announcement:' || NEW.id
  FROM public.profiles p
  LEFT JOIN public.notification_preferences np ON np.user_id = p.id
  WHERE p.role = 'student'
    AND (NEW.department_id IS NULL OR p.department_id = NEW.department_id)
    AND COALESCE(np.in_app_enabled, true) = true
  ON CONFLICT (user_id, event_key) WHERE event_key IS NOT NULL DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_announcement_created ON public.announcements;
CREATE TRIGGER trg_notify_announcement_created
  AFTER INSERT ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_announcement_created();
