-- 0016_school_crm_hub_upgrade.sql
-- Babbal Exchange — School CRM Hub Upgrade:
--   1. Configurable Setup & Branding (pre-seeded with Babbal Exchange identity)
--   2. Two-Way Threaded Inbox + AI Thread Intelligence columns on school_outreach_emails
--   3. Interactive Calendar & Follow-Up Reminders table (school_calendar_events)

CREATE TABLE IF NOT EXISTS public.school_crm_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  brand_name TEXT NOT NULL DEFAULT 'Babbal Exchange',
  accent_color TEXT NOT NULL DEFAULT '#FF5733',
  website_url TEXT NOT NULL DEFAULT 'https://www.babbalexchange.com',
  sender_name TEXT NOT NULL DEFAULT 'Babbal Exchange — EX Changeable School Team',
  sender_email TEXT NOT NULL DEFAULT 'hello@mail.babbalexchange.com',
  reply_to_email TEXT NOT NULL DEFAULT 'lockinexchange@gmail.com',
  signature TEXT NOT NULL DEFAULT E'Warm regards,\nBabbal Exchange — EX Changeable School Team\nHave This. Need That. EXCHANGE it.\nlockinexchange@gmail.com | https://www.babbalexchange.com/ex-changeable#school',
  followup_days INTEGER NOT NULL DEFAULT 4,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kathmandu',
  auto_stage_update BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.school_crm_settings ENABLE ROW LEVEL SECURITY;

INSERT INTO public.school_crm_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

-- Upgrade school_outreach_emails to support two-way threaded conversations & AI intelligence
ALTER TABLE public.school_outreach_emails
  ADD COLUMN IF NOT EXISTS direction TEXT NOT NULL DEFAULT 'outbound' CHECK (direction IN ('outbound', 'inbound')),
  ADD COLUMN IF NOT EXISTS from_email TEXT,
  ADD COLUMN IF NOT EXISTS ai_summary TEXT,
  ADD COLUMN IF NOT EXISTS ai_intent TEXT,
  ADD COLUMN IF NOT EXISTS opportunity_score INTEGER,
  ADD COLUMN IF NOT EXISTS needs_reply BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS detected_dates JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS suggested_reply TEXT;

-- Calendar & Follow-Up Events for School Outreach
CREATE TABLE IF NOT EXISTS public.school_calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES public.nepal_school_prospects(id) ON DELETE CASCADE,
  school_name TEXT,
  title TEXT NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'meeting' CHECK (event_type IN ('meeting', 'followup', 'call', 'visit', 'deadline')),
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ,
  location TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.school_calendar_events ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_school_calendar_start ON public.school_calendar_events (start_at ASC);
