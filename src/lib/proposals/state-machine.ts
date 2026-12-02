import { ProposalStatus } from '@/lib/types';

const ALLOWED_TRANSITIONS: Record<ProposalStatus, ProposalStatus[]> = {
  pending: ['counteroffered', 'accepted', 'rejected', 'withdrawn', 'expired'],
  counteroffered: ['pending', 'accepted', 'rejected', 'withdrawn', 'expired'],
  accepted: ['agreed', 'cancelled'],
  agreed: ['completed', 'cancelled', 'disputed'],
  rejected: [],
  withdrawn: [],
  expired: [],
  completed: [],
  cancelled: [],
  disputed: ['completed', 'cancelled'],
};

export function canTransitionProposal(from: ProposalStatus, to: ProposalStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isDualConfirmed(
  proposerConfirmedAt: string | null,
  receiverConfirmedAt: string | null
): boolean {
  return Boolean(proposerConfirmedAt && receiverConfirmedAt);
}

export function assertNotSelfExchange(proposerId: string, receiverId: string): void {
  if (proposerId === receiverId) {
    throw new Error('Self-exchange is not permitted.');
  }
}
