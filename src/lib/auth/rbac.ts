import { AdminRole } from '@/lib/types';

export type Permission =
  | 'users:read'
  | 'users:suspend'
  | 'listings:moderate'
  | 'categories:manage'
  | 'exchanges:investigate'
  | 'communities:manage'
  | 'events:approve'
  | 'vault:review'
  | 'vault:intake'
  | 'vault:allocate'
  | 'csr:manage'
  | 'giveaways:manage'
  | 'ex_ledger:adjust'
  | 'business:verify'
  | 'schools:manage'
  | 'analytics:view'
  | 'social:manage'
  | 'ai_agents:supervise'
  | 'roles:assign'
  | 'audit_logs:read';

const ALL_PERMISSIONS: Permission[] = [
  'users:read',
  'users:suspend',
  'listings:moderate',
  'categories:manage',
  'exchanges:investigate',
  'communities:manage',
  'events:approve',
  'vault:review',
  'vault:intake',
  'vault:allocate',
  'csr:manage',
  'giveaways:manage',
  'ex_ledger:adjust',
  'business:verify',
  'schools:manage',
  'analytics:view',
  'social:manage',
  'ai_agents:supervise',
  'roles:assign',
  'audit_logs:read',
];

const ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
  super_admin: ALL_PERMISSIONS,
  platform_admin: ALL_PERMISSIONS.filter((p) => p !== 'roles:assign'),
  operations_manager: [
    'users:read',
    'listings:moderate',
    'exchanges:investigate',
    'communities:manage',
    'events:approve',
    'vault:review',
    'vault:allocate',
    'analytics:view',
    'audit_logs:read',
  ],
  content_manager: ['listings:moderate', 'communities:manage', 'social:manage'],
  listing_moderator: ['listings:moderate', 'categories:manage'],
  exchange_manager: ['listings:moderate', 'exchanges:investigate'],
  giveaway_manager: ['listings:moderate', 'giveaways:manage'],
  community_manager: ['communities:manage', 'users:read'],
  event_manager: ['events:approve', 'communities:manage', 'vault:allocate'],
  vault_manager: ['vault:review', 'vault:intake', 'vault:allocate', 'audit_logs:read'],
  vault_inventory_officer: ['vault:intake', 'vault:allocate', 'audit_logs:read'],
  csr_campaign_manager: ['csr:manage', 'analytics:view'],
  ex_rewards_manager: ['ex_ledger:adjust', 'analytics:view', 'audit_logs:read'],
  exp_manager: ['ex_ledger:adjust', 'analytics:view', 'audit_logs:read'],
  business_verification_manager: ['business:verify', 'users:read'],
  school_programme_manager: ['schools:manage', 'events:approve', 'audit_logs:read'],
  school_programme_coordinator: ['schools:manage'],
  customer_support: ['users:read', 'exchanges:investigate', 'listings:moderate'],
  data_analyst: ['analytics:view'],
  social_media_manager: ['social:manage', 'analytics:view'],
  ai_agent_supervisor: ['ai_agents:supervise', 'audit_logs:read'],
};

export function hasPermission(roles: AdminRole[], required: Permission): boolean {
  return roles.some((role) => ROLE_PERMISSIONS[role]?.includes(required));
}

export function getPermissionsForRoles(roles: AdminRole[]): Permission[] {
  const set = new Set<Permission>();
  for (const role of roles) {
    for (const perm of ROLE_PERMISSIONS[role] ?? []) {
      set.add(perm);
    }
  }
  return Array.from(set);
}

export const ALL_ADMIN_ROLES: AdminRole[] = Object.keys(ROLE_PERMISSIONS) as AdminRole[];
