import { ExLedgerEntry } from '@/lib/types';

export interface ExAchievement {
  id: string;
  name: string;
  minExs: number;
  description: string;
}

export const EX_ACHIEVEMENTS: ExAchievement[] = [
  { id: 'first_ex', name: 'First EX', minExs: 100, description: 'Completed your very first exchange' },
  { id: 'ex_explorer', name: 'EX Explorer', minExs: 300, description: 'Actively exploring community exchanges' },
  { id: 'ex_connector', name: 'EX Connector', minExs: 750, description: 'Connecting people and possessions' },
  { id: 'ex_champion', name: 'EX Champion', minExs: 1500, description: 'Champion of cashless value exchange' },
  { id: 'community_builder', name: 'Community Builder', minExs: 3000, description: 'Helping grow local EX communities' },
  { id: 'exchange_ambassador', name: 'Exchange Ambassador', minExs: 5000, description: 'Leading the global barter movement' },
  { id: 'business_expert', name: 'Business EXpert', minExs: 7500, description: 'Master of B2B resource exchanges' },
  { id: 'ex_legend', name: 'EX Legend', minExs: 12000, description: 'Legendary contributor to LOCK IN EXCHANGE' },
];

export const DEFAULT_EX_REWARD_RULES: Record<string, number> = {
  exchange_completed: 100,
  event_participation: 50,
  school_activity: 40,
  referral_completed: 75,
  community_story: 25,
  event_organiser: 150,
};

export function calculateExBalance(entries: ExLedgerEntry[]): number {
  return entries.reduce((sum, entry) => {
    if (entry.status === 'reversed') return sum;
    return sum + entry.delta;
  }, 0);
}

export function getUnlockedAchievements(totalExsEarned: number): ExAchievement[] {
  return EX_ACHIEVEMENTS.filter((a) => totalExsEarned >= a.minExs);
}

export function hasDuplicateReward(
  entries: ExLedgerEntry[],
  userId: string,
  activityType: string,
  referenceId: string
): boolean {
  return entries.some(
    (e) =>
      e.userId === userId &&
      e.activityType === activityType &&
      e.referenceId === referenceId &&
      e.status === 'posted' &&
      e.delta > 0
  );
}
