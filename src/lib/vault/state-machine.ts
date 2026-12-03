export type VaultStatus =
  | 'submission_requested'
  | 'info_required'
  | 'approved'
  | 'rejected'
  | 'withdrawn'
  | 'physically_received'
  | 'inspected'
  | 'stored'
  | 'allocated_to_event'
  | 'exchanged'
  | 'returned_to_owner'
  | 'damaged_or_disputed';

export interface VaultCustodyEvent {
  id: string;
  fromStatus: VaultStatus | null;
  toStatus: VaultStatus;
  actorId: string;
  actorRole: string;
  note: string;
  timestamp: string;
}

export type VaultInventoryStream = 'exchange_inventory' | 'giving_inventory';

export interface VaultSubmission {
  id: string;
  submissionRef: string;
  inventoryStream?: VaultInventoryStream;
  inventoryId?: string;
  qrCodeRef?: string;
  ownerId: string;
  ownerName: string;
  title: string;
  description: string;
  categorySlug: string;
  condition: string;
  city: string;
  ownershipDeclared: boolean;
  reasonForSubmission: string;
  preferredEventSlug?: string;
  allocatedEventTitle?: string;
  storageLocationPrivate?: string;
  status: VaultStatus;
  custodyHistory: VaultCustodyEvent[];
  createdAt: string;
  updatedAt: string;
}

const ALLOWED_VAULT_TRANSITIONS: Record<VaultStatus, VaultStatus[]> = {
  submission_requested: ['info_required', 'approved', 'rejected', 'withdrawn'],
  info_required: ['approved', 'rejected', 'withdrawn'],
  approved: ['physically_received', 'withdrawn', 'rejected'],
  rejected: [],
  withdrawn: [],
  physically_received: ['inspected', 'damaged_or_disputed', 'returned_to_owner'],
  inspected: ['stored', 'returned_to_owner', 'damaged_or_disputed'],
  stored: ['allocated_to_event', 'returned_to_owner', 'damaged_or_disputed'],
  allocated_to_event: ['exchanged', 'stored', 'returned_to_owner', 'damaged_or_disputed'],
  exchanged: [],
  returned_to_owner: [],
  damaged_or_disputed: ['stored', 'returned_to_owner'],
};

export function canTransitionVaultStatus(from: VaultStatus, to: VaultStatus): boolean {
  return ALLOWED_VAULT_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isPhysicallyInVault(status: VaultStatus): boolean {
  return ['physically_received', 'inspected', 'stored', 'allocated_to_event'].includes(status);
}

export function generateVaultSubmissionRef(): string {
  return `VLT-SUB-${Date.now().toString().slice(-6)}`;
}

export function generateVaultInventoryId(): { inventoryId: string; qrCodeRef: string } {
  const code = `VLT-INV-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  return { inventoryId: code, qrCodeRef: `QR:${code}` };
}
