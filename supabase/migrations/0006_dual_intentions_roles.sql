-- Migration 0006: Commit additional RBAC roles before referencing them in RLS policies
ALTER TYPE admin_role_enum ADD VALUE IF NOT EXISTS 'exchange_manager';
ALTER TYPE admin_role_enum ADD VALUE IF NOT EXISTS 'giveaway_manager';
ALTER TYPE admin_role_enum ADD VALUE IF NOT EXISTS 'csr_campaign_manager';
