-- Step 1: Commit new enum roles before using them in RLS policies
ALTER TYPE admin_role_enum ADD VALUE IF NOT EXISTS 'vault_manager';
ALTER TYPE admin_role_enum ADD VALUE IF NOT EXISTS 'vault_inventory_officer';
ALTER TYPE admin_role_enum ADD VALUE IF NOT EXISTS 'school_programme_manager';
ALTER TYPE admin_role_enum ADD VALUE IF NOT EXISTS 'exp_manager';
