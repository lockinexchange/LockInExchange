import { ExLedgerEntry } from '@/lib/types';

export interface ExpAchievement {
  id: string;
  name: string;
  minExp: number;
  description: string;
}

export const EXP_ACHIEVEMENTS: ExpAchievement[] = [
  { id: 'first_exchange', name: 'First Exchange', minExp: 100, description: 'Completed your very first confirmed exchange' },
  { id: 'exchange_explorer', name: 'Exchange Explorer', minExp: 300, description: 'Actively exploring community exchanges' },
  { id: 'exchange_connector', name: 'Exchange Connector', minExp: 750, description: 'Connecting people, items, and skills' },
  { id: 'exchange_champion', name: 'Exchange Champion', minExp: 1500, description: 'Champion of cashless value exchange' },
  { id: 'community_builder', name: 'Community Builder', minExp: 3000, description: 'Growing local exchange communities & events' },
  { id: 'exchange_ambassador', name: 'Exchange Ambassador', minExp: 5000, description: 'Leading the global exchange movement' },
  { id: 'business_partner', name: 'Business Exchange Pro', minExp: 7500, description: 'Master of B2B resource exchanges' },
  { id: 'exchange_legend', name: 'Exchange Legend', minExp: 12000, description: 'Legendary contributor to the ecosystem' },
];

export const DEFAULT_EXP_REWARD_RULES: Record<string, number> = {
  exchange_completed: 100,
  event_participation: 50,
  school_activity: 40,
  referral_completed: 75,
  community_story: 25,
  event_organiser: 150,
};

// Backward-compatible aliases
export const EX_ACHIEVEMENTS = EXP_ACHIEVEMENTS;
export const DEFAULT_EX_REWARD_RULES = DEFAULT_EXP_REWARD_RULES;

export function calculateExBalance(entries: ExLedgerEntry[]): number {
  return entries.reduce((sum, entry) => {
    if (entry.status === 'reversed') return sum;
    return sum + entry.delta;
  }, 0);
}

export function getUnlockedAchievements(totalExpEarned: number): ExpAchievement[] {
  return EXP_ACHIEVEMENTS.filter((a) => totalExpEarned >= a.minExp);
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
