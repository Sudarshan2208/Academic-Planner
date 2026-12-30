-- Track email reminder deliveries independently of in-app notifications
-- Prevents duplicate emails even when in_app_enabled is false.

CREATE TABLE IF NOT EXISTS public.reminder_email_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_key TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, event_key)
);

ALTER TABLE public.reminder_email_deliveries ENABLE ROW LEVEL SECURITY;

-- Only service_role (Edge Functions) accesses this table; no client policies needed.
