-- Step 2: Online Exchange Vault, Custody Logs & School Applications tables + RLS
CREATE TABLE IF NOT EXISTS public.vault_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_ref TEXT NOT NULL UNIQUE,
  inventory_id TEXT UNIQUE,
  qr_code_ref TEXT UNIQUE,
  owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category_id UUID REFERENCES public.categories(id),
  condition TEXT,
  city TEXT NOT NULL,
  ownership_declared BOOLEAN NOT NULL DEFAULT FALSE,
  reason_for_submission TEXT,
  storage_location_private TEXT,
  allocated_event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'submission_requested' CHECK (
    status IN (
      'submission_requested',
      'info_required',
      'approved',
      'rejected',
      'withdrawn',
      'physically_received',
      'inspected',
      'stored',
      'allocated_to_event',
      'exchanged',
      'returned_to_owner',
      'damaged_or_disputed'
    )
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.vault_custody_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_submission_id UUID NOT NULL REFERENCES public.vault_submissions(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  actor_id UUID REFERENCES public.profiles(id),
  actor_role TEXT NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.school_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_name TEXT NOT NULL,
  school_type TEXT NOT NULL,
  city TEXT NOT NULL,
  country_code TEXT NOT NULL DEFAULT 'NP',
  website TEXT,
  official_email_private TEXT NOT NULL,
  principal_name TEXT NOT NULL,
  coordinator_name TEXT NOT NULL,
  estimated_students INT NOT NULL DEFAULT 100,
  proposed_activities TEXT,
  safeguarding_consent BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (
    status IN ('submitted', 'under_review', 'info_required', 'approved', 'rejected', 'onboarding', 'active', 'suspended')
  ),
  reviewed_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.vault_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_custody_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vault_owner_or_staff_read" ON public.vault_submissions;
CREATE POLICY "vault_owner_or_staff_read" ON public.vault_submissions
  FOR SELECT USING (
    status IN ('stored', 'allocated_to_event')
    OR owner_id = auth.uid()
    OR public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'vault_manager', 'vault_inventory_officer']::admin_role_enum[])
  );

DROP POLICY IF EXISTS "school_apps_staff_read" ON public.school_applications;
CREATE POLICY "school_apps_staff_read" ON public.school_applications
  FOR SELECT USING (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'school_programme_manager', 'school_programme_coordinator']::admin_role_enum[])
  );
