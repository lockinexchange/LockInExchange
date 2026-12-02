-- ============================================================================
-- LOCK IN EXCHANGE — INITIAL POSTGRESQL / SUPABASE SCHEMA
-- Non-Negotiable Rule: ZERO price, monetary value, or cash-topup fields.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 1. ENUMS
CREATE TYPE user_type_enum AS ENUM (
  'individual',
  'household',
  'student',
  'freelancer',
  'small_business',
  'registered_company',
  'community_organiser',
  'school_coordinator',
  'partner_business',
  'platform_admin'
);

CREATE TYPE admin_role_enum AS ENUM (
  'super_admin',
  'platform_admin',
  'operations_manager',
  'content_manager',
  'listing_moderator',
  'community_manager',
  'event_manager',
  'ex_rewards_manager',
  'business_verification_manager',
  'school_programme_coordinator',
  'customer_support',
  'data_analyst',
  'social_media_manager',
  'ai_agent_supervisor'
);

CREATE TYPE listing_type_enum AS ENUM (
  'physical_product',
  'household_possession',
  'professional_service',
  'personal_skill',
  'business_service',
  'equipment',
  'land',
  'house',
  'commercial_property',
  'agricultural_asset',
  'other_asset'
);

CREATE TYPE listing_status_enum AS ENUM (
  'draft',
  'pending_moderation',
  'active',
  'paused',
  'reserved',
  'exchange_in_progress',
  'exchanged',
  'expired',
  'removed'
);

CREATE TYPE exchange_division_enum AS ENUM (
  'community',
  'business'
);

CREATE TYPE proposal_status_enum AS ENUM (
  'pending',
  'counteroffered',
  'accepted',
  'rejected',
  'withdrawn',
  'expired',
  'agreed',
  'completed',
  'cancelled',
  'disputed'
);

CREATE TYPE property_verification_status_enum AS ENUM (
  'ownership_declared',
  'documents_submitted',
  'documents_reviewed',
  'verification_pending',
  'verification_completed'
);

-- 2. USERS & PROFILES (extends auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  phone_consent BOOLEAN NOT NULL DEFAULT FALSE,
  country_code TEXT NOT NULL DEFAULT 'NP',
  province TEXT,
  city TEXT,
  locality TEXT,
  avatar_url TEXT,
  user_type user_type_enum NOT NULL DEFAULT 'individual',
  preferred_language TEXT NOT NULL DEFAULT 'en',
  bio TEXT,
  is_founding_exchanger BOOLEAN NOT NULL DEFAULT FALSE,
  founding_verified_at TIMESTAMPTZ,
  account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'restricted', 'suspended', 'deleted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role admin_role_enum NOT NULL,
  granted_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, role)
);

-- 3. BUSINESS PROFILES
CREATE TABLE public.business_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  logo_url TEXT,
  registration_number TEXT,
  description TEXT,
  industry TEXT NOT NULL,
  country_code TEXT NOT NULL,
  city TEXT,
  contact_person TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  verified_by UUID REFERENCES public.profiles(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.business_team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  team_role TEXT NOT NULL DEFAULT 'member' CHECK (team_role IN ('owner', 'manager', 'member')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(business_id, user_id)
);

-- 4. CATEGORIES & COMMUNITIES
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID REFERENCES public.categories(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_ne TEXT,
  icon TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_regulated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.communities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  category_id UUID REFERENCES public.categories(id),
  division exchange_division_enum NOT NULL DEFAULT 'community',
  is_official BOOLEAN NOT NULL DEFAULT FALSE,
  approval_status TEXT NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  created_by UUID REFERENCES public.profiles(id),
  member_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.community_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'moderator', 'admin')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(community_id, user_id)
);

-- 5. GUEST OWNERSHIP TOKENS (Hashed, Never Exposed)
CREATE TABLE public.guest_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash TEXT NOT NULL UNIQUE,
  contact_email TEXT,
  contact_phone TEXT,
  preferred_channel TEXT NOT NULL DEFAULT 'email' CHECK (preferred_channel IN ('email', 'phone')),
  claimed_by UUID REFERENCES public.profiles(id),
  claimed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '90 days'),
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (contact_email IS NOT NULL OR contact_phone IS NOT NULL)
);

-- 6. LISTINGS (NO PRICE / VALUE FIELDS)
CREATE TABLE public.listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  guest_token_id UUID REFERENCES public.guest_tokens(id) ON DELETE SET NULL,
  business_id UUID REFERENCES public.business_profiles(id) ON DELETE SET NULL,
  division exchange_division_enum NOT NULL DEFAULT 'community',
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category_id UUID NOT NULL REFERENCES public.categories(id),
  subcategory_id UUID REFERENCES public.categories(id),
  listing_type listing_type_enum NOT NULL,
  condition TEXT,
  specifications JSONB NOT NULL DEFAULT '{}'::jsonb,
  country_code TEXT NOT NULL DEFAULT 'NP',
  province TEXT,
  city TEXT NOT NULL,
  locality TEXT,
  availability TEXT,
  open_to_other_offers BOOLEAN NOT NULL DEFAULT TRUE,
  excluded_preferences TEXT,
  status listing_status_enum NOT NULL DEFAULT 'active',
  view_count INT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '60 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (owner_id IS NOT NULL OR guest_token_id IS NOT NULL)
);

CREATE TABLE public.listing_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  media_type TEXT NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Maximum 3 preferred exchange options per listing enforced by slot_number CHECK (1..3)
CREATE TABLE public.listing_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  slot_number INT NOT NULL CHECK (slot_number BETWEEN 1 AND 3),
  category_id UUID REFERENCES public.categories(id),
  subcategory_id UUID REFERENCES public.categories(id),
  target_title TEXT NOT NULL,
  description TEXT,
  reference_image_url TEXT,
  UNIQUE(listing_id, slot_number)
);

-- 7. PROPERTY & HIGH-VALUE ASSET WORKFLOW
CREATE TABLE public.property_details (
  listing_id UUID PRIMARY KEY REFERENCES public.listings(id) ON DELETE CASCADE,
  property_type TEXT NOT NULL CHECK (property_type IN ('land', 'house', 'apartment', 'commercial', 'agricultural', 'other')),
  district TEXT,
  municipality TEXT,
  land_area NUMERIC,
  land_unit TEXT,
  road_access TEXT,
  infrastructure JSONB NOT NULL DEFAULT '[]'::jsonb,
  ownership_declared BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status property_verification_status_enum NOT NULL DEFAULT 'ownership_declared',
  legal_disclaimer_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE public.property_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.property_details(listing_id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  document_type TEXT NOT NULL,
  uploaded_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. EXCHANGE PROPOSALS & STATE MACHINE
CREATE TABLE public.exchange_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE RESTRICT,
  proposer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  receiver_id UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status proposal_status_enum NOT NULL DEFAULT 'pending',
  message TEXT,
  proposer_confirmed_at TIMESTAMPTZ,
  receiver_confirmed_at TIMESTAMPTZ,
  agreed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '14 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (proposer_id <> receiver_id)
);

CREATE TABLE public.proposal_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id UUID NOT NULL REFERENCES public.exchange_proposals(id) ON DELETE CASCADE,
  offered_listing_id UUID REFERENCES public.listings(id) ON DELETE SET NULL,
  custom_offer_title TEXT,
  custom_offer_description TEXT,
  revision INT NOT NULL DEFAULT 1
);

-- 9. PRIVATE IN-APP CHAT & EXPLICIT CONTACT SHARING
CREATE TABLE public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id UUID REFERENCES public.exchange_proposals(id) ON DELETE SET NULL,
  participant_a UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  participant_b UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_archived_a BOOLEAN NOT NULL DEFAULT FALSE,
  is_archived_b BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(proposal_id, participant_a, participant_b)
);

CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'proposal_card', 'counteroffer_card', 'status_update', 'shared_contact')),
  body TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.contact_share_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sharer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  shared_fields JSONB NOT NULL,
  confirmed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. EXs REWARD & RECOGNITION LEDGER (IMMUTABLE)
CREATE TABLE public.ex_reward_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_type TEXT NOT NULL UNIQUE,
  points INT NOT NULL CHECK (points >= 0),
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by UUID REFERENCES public.profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.ex_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  delta INT NOT NULL,
  activity_type TEXT NOT NULL,
  reference_id UUID,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('posted', 'reversed')),
  adjusted_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX ex_ledger_unique_reward_idx
  ON public.ex_ledger (user_id, activity_type, reference_id)
  WHERE reference_id IS NOT NULL AND status = 'posted' AND delta > 0;

CREATE OR REPLACE FUNCTION prevent_ex_ledger_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'ex_ledger is immutable; create a compensating entry instead.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ex_ledger_immutable_update
  BEFORE UPDATE OR DELETE ON public.ex_ledger
  FOR EACH ROW EXECUTE FUNCTION prevent_ex_ledger_mutation();

-- 11. EX CHANGEABLE EVENTS & EX CHANGEABLE SCHOOL
CREATE TABLE public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  edition TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  event_date TIMESTAMPTZ NOT NULL,
  venue TEXT NOT NULL,
  city TEXT NOT NULL,
  country_code TEXT NOT NULL DEFAULT 'NP',
  capacity INT,
  is_official BOOLEAN NOT NULL DEFAULT FALSE,
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected', 'completed')),
  organiser_id UUID NOT NULL REFERENCES public.profiles(id),
  image_url TEXT,
  impact_metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.schools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  country_code TEXT NOT NULL DEFAULT 'NP',
  coordinator_id UUID REFERENCES public.profiles(id),
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'suspended')),
  safeguarding_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.school_clubs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  guardian_consent_required BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. NOTIFICATIONS, AI AGENTS, SOCIAL & AUDIT LOGS
CREATE TABLE public.notification_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key TEXT NOT NULL UNIQUE,
  title_template TEXT NOT NULL,
  body_template TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  guest_token_id UUID REFERENCES public.guest_tokens(id) ON DELETE CASCADE,
  template_key TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'in_app',
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.social_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform TEXT NOT NULL CHECK (platform IN ('instagram', 'facebook', 'tiktok', 'youtube', 'linkedin')),
  content_type TEXT NOT NULL,
  caption TEXT NOT NULL,
  hashtags TEXT[],
  media_urls TEXT[],
  approval_status TEXT NOT NULL DEFAULT 'draft' CHECK (approval_status IN ('draft', 'pending_approval', 'approved', 'published', 'rejected')),
  ugc_consent_verified BOOLEAN NOT NULL DEFAULT FALSE,
  scheduled_for TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  created_by_agent TEXT,
  approved_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.ai_agent_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_name TEXT NOT NULL,
  permission_tier TEXT NOT NULL CHECK (permission_tier IN ('automatic', 'approval_required', 'restricted')),
  action_summary TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('completed', 'pending_approval', 'blocked', 'failed')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id),
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
