-- Faculty-Subject Assignments, Student Enrollments, Assignment Attachments & Date Validation

-- ============================================================================
-- 1. NEW RELATIONSHIP TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.subject_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (subject_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_subject_enrollments_student ON public.subject_enrollments(student_id);

-- ============================================================================
-- 2. EXTEND ASSIGNMENTS TABLE
-- ============================================================================

ALTER TABLE public.assignments
  ADD COLUMN IF NOT EXISTS instructions TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS estimated_effort_minutes INTEGER CHECK (estimated_effort_minutes IS NULL OR estimated_effort_minutes > 0),
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS attachment_path TEXT;

CREATE INDEX IF NOT EXISTS idx_assignments_is_archived ON public.assignments(is_archived);

-- ============================================================================
-- 3. DATE VALIDATION & SERVER-GENERATED TIMESTAMPS
-- ============================================================================

-- Ensure assignment deadlines cannot be set in the past on creation or deadline change
CREATE OR REPLACE FUNCTION public.validate_assignment_due_date()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND NEW.due_at IS DISTINCT FROM OLD.due_at) THEN
    IF NEW.due_at <= now() THEN
      RAISE EXCEPTION 'Assignment deadline must be in the future.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_assignment_future_due_date ON public.assignments;
CREATE TRIGGER enforce_assignment_future_due_date
  BEFORE INSERT OR UPDATE ON public.assignments
  FOR EACH ROW EXECUTE FUNCTION public.validate_assignment_due_date();

-- Ensure students cannot choose their own submission timestamp
-- Updates submitted_at only on insert or genuine student submission/resubmission transitions;
-- faculty/admin grading updates never alter submitted_at.
CREATE OR REPLACE FUNCTION public.enforce_submission_server_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.submitted_at = now();
  ELSIF TG_OP = 'UPDATE' THEN
    IF auth.uid() IS NOT NULL
       AND auth.uid() = OLD.student_id
       AND NOT public.is_admin()
       AND (
         NEW.document_path IS DISTINCT FROM OLD.document_path
         OR NEW.notes IS DISTINCT FROM OLD.notes
         OR (NEW.status = 'resubmitted' AND OLD.status IS DISTINCT FROM 'resubmitted')
       ) THEN
      NEW.submitted_at = now();
    ELSE
      NEW.submitted_at = OLD.submitted_at;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_submission_server_timestamp ON public.submissions;
CREATE TRIGGER set_submission_server_timestamp
  BEFORE INSERT OR UPDATE ON public.submissions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_submission_server_timestamp();

-- ============================================================================
-- 4. AUTHORIZATION HELPERS & RLS UPDATES
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_enrolled_in_subject(target_subject_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.subject_enrollments se
    WHERE se.subject_id = target_subject_id
      AND se.student_id = auth.uid()
  );
$$;

ALTER TABLE public.subject_enrollments ENABLE ROW LEVEL SECURITY;

-- Subject enrollments: students view own; admins manage all
DROP POLICY IF EXISTS "Students can view own enrollments" ON public.subject_enrollments;
CREATE POLICY "Students can view own enrollments"
  ON public.subject_enrollments FOR SELECT
  TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Authorized faculty can view subject enrollments" ON public.subject_enrollments;
DROP POLICY IF EXISTS "Admins can manage subject enrollments" ON public.subject_enrollments;
CREATE POLICY "Admins can manage subject enrollments"
  ON public.subject_enrollments FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Update Assignments RLS:
-- Students see only published, non-archived assignments for enrolled subjects
DROP POLICY IF EXISTS "Students can view published assignments" ON public.assignments;
DROP POLICY IF EXISTS "Students can view enrolled published assignments" ON public.assignments;
CREATE POLICY "Students can view enrolled published assignments"
  ON public.assignments FOR SELECT
  TO authenticated
  USING (
    is_published = true
    AND is_archived = false
    AND public.is_enrolled_in_subject(subject_id)
  );

-- Admins can manage all assignments
DROP POLICY IF EXISTS "Admins can manage assignments" ON public.assignments;
DROP POLICY IF EXISTS "Authorized faculty can manage subject assignments" ON public.assignments;
CREATE POLICY "Admins can manage all assignments"
  ON public.assignments FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 5. PRIVATE STORAGE BUCKET FOR ASSIGNMENT ATTACHMENTS
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('assignment-attachments', 'assignment-attachments', false)
ON CONFLICT (id) DO UPDATE SET public = false;

-- Admins can upload/manage attachments under <subject_id>/<filename>
DROP POLICY IF EXISTS "Authorized faculty can upload assignment attachments" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload assignment attachments" ON storage.objects;
CREATE POLICY "Admins can upload assignment attachments"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'assignment-attachments'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Authorized faculty can update assignment attachments" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update assignment attachments" ON storage.objects;
CREATE POLICY "Admins can update assignment attachments"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'assignment-attachments'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'assignment-attachments'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Authorized faculty can delete assignment attachments" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete assignment attachments" ON storage.objects;
CREATE POLICY "Admins can delete assignment attachments"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'assignment-attachments'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Authorized faculty and enrolled students can view assignment attachments" ON storage.objects;
DROP POLICY IF EXISTS "Admins and enrolled students can view assignment attachments" ON storage.objects;
CREATE POLICY "Admins and enrolled students can view assignment attachments"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'assignment-attachments'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.assignments a
        WHERE a.attachment_path = name
          AND a.is_published = true
          AND a.is_archived = false
          AND public.is_enrolled_in_subject(a.subject_id)
      )
    )
  );

-- Ensure grants on new table
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subject_enrollments TO authenticated;
