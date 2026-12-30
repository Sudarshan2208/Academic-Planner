-- Additive migration: Join Codes & Institution Enrollment Tracking

-- 1. Extend profiles with enrollment tracking columns
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS enrollment_type TEXT NOT NULL DEFAULT 'independent'
    CHECK (enrollment_type IN ('institution', 'independent')),
  ADD COLUMN IF NOT EXISTS cohort_code TEXT,
  ADD COLUMN IF NOT EXISTS institution_verified BOOLEAN NOT NULL DEFAULT false;

-- 2. Create join_codes table
CREATE TABLE IF NOT EXISTS public.join_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  institution TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student')),
  expires_at TIMESTAMPTZ,
  max_uses INTEGER CHECK (max_uses IS NULL OR max_uses > 0),
  uses_count INTEGER NOT NULL DEFAULT 0 CHECK (uses_count >= 0),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_join_codes_code ON public.join_codes(code);

ALTER TABLE public.join_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage join codes" ON public.join_codes;
CREATE POLICY "Admins can manage join codes"
  ON public.join_codes FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.join_codes TO authenticated;

-- 3. Atomic RPC to redeem a join code for the authenticated caller
CREATE OR REPLACE FUNCTION public.redeem_join_code(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_clean TEXT := upper(trim(COALESCE(p_code, '')));
  v_row public.join_codes%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to redeem a join code.';
  END IF;

  IF v_clean = '' THEN
    RAISE EXCEPTION 'Join code cannot be empty.';
  END IF;

  SELECT * INTO v_row
  FROM public.join_codes
  WHERE upper(code) = v_clean
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid join code.';
  END IF;

  IF v_row.expires_at IS NOT NULL AND v_row.expires_at <= now() THEN
    RAISE EXCEPTION 'This join code has expired.';
  END IF;

  IF v_row.max_uses IS NOT NULL AND v_row.uses_count >= v_row.max_uses THEN
    RAISE EXCEPTION 'This join code has reached its maximum number of uses.';
  END IF;

  UPDATE public.join_codes
  SET uses_count = uses_count + 1
  WHERE id = v_row.id;

  UPDATE public.profiles
  SET enrollment_type = 'institution',
      cohort_code = v_row.code,
      institution_verified = true
  WHERE id = v_uid;

  RETURN jsonb_build_object(
    'code', v_row.code,
    'institution', v_row.institution,
    'department', v_row.department
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.redeem_join_code(TEXT) TO authenticated;
