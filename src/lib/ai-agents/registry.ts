export type AgentPermissionTier = 'automatic' | 'approval_required' | 'restricted';

export interface AiAgentSpec {
  id: string;
  name: string;
  purpose: string;
  permissionTier: AgentPermissionTier;
  enabled: boolean;
  schedule: string;
  lastRunStatus: 'completed' | 'pending_approval' | 'idle';
  lastActionSummary: string;
}

export const AI_AGENTS: AiAgentSpec[] = [
  {
    id: 'content-research',
    name: 'Content Research Agent',
    purpose: 'Identify exchange & sustainability trends and suggest content opportunities.',
    permissionTier: 'automatic',
    enabled: true,
    schedule: 'Daily 06:00 UTC',
    lastRunStatus: 'completed',
    lastActionSummary: 'Identified 5 circular-economy & student textbook swap trends.',
  },
  {
    id: 'social-strategist',
    name: 'Social Media Strategist Agent',
    purpose: 'Prepare weekly content calendars and recommend campaign themes.',
    permissionTier: 'automatic',
    enabled: true,
    schedule: 'Mondays 07:00 UTC',
    lastRunStatus: 'completed',
    lastActionSummary: 'Drafted 7-day EX Changeable Kathmandu launch calendar.',
  },
  {
    id: 'copywriting',
    name: 'Copywriting Agent',
    purpose: 'Draft captions, Reels/Shorts scripts, hooks, and hashtags (#LockInExchange).',
    permissionTier: 'approval_required',
    enabled: true,
    schedule: 'On Demand',
    lastRunStatus: 'pending_approval',
    lastActionSummary: '3 Instagram carousel captions awaiting Social Media Manager approval.',
  },
  {
    id: 'repurposing',
    name: 'Content Repurposing Agent',
    purpose: 'Convert approved exchange stories into social posts and website stories.',
    permissionTier: 'approval_required',
    enabled: true,
    schedule: 'On Story Approval',
    lastRunStatus: 'idle',
    lastActionSummary: 'Ready to repurpose verified Exchange Stories.',
  },
  {
    id: 'community-engagement',
    name: 'Community Engagement Agent',
    purpose: 'Detect FAQs, draft replies, and escalate user complaints.',
    permissionTier: 'approval_required',
    enabled: true,
    schedule: 'Every 2 hours',
    lastRunStatus: 'completed',
    lastActionSummary: 'Drafted 2 FAQ responses for guest listing recovery.',
  },
  {
    id: 'analytics',
    name: 'Analytics Agent',
    purpose: 'Analyze marketplace liquidity, completion rates, and weekly KPIs.',
    permissionTier: 'automatic',
    enabled: true,
    schedule: 'Weekly Sunday',
    lastRunStatus: 'completed',
    lastActionSummary: 'Generated weekly supply-demand balance report (no PII).',
  },
  {
    id: 'campaign',
    name: 'Campaign Agent',
    purpose: 'Prepare EX Changeable and EX Changeable School campaign briefs.',
    permissionTier: 'approval_required',
    enabled: true,
    schedule: 'Bi-weekly',
    lastRunStatus: 'pending_approval',
    lastActionSummary: 'Prepared #EXChangeableSchool outreach pack for 12 schools.',
  },
  {
    id: 'operations',
    name: 'Operations Agent',
    purpose: 'Detect stale listings, unusual swap patterns, and alert moderators.',
    permissionTier: 'restricted',
    enabled: true,
    schedule: 'Every 30 mins',
    lastRunStatus: 'completed',
    lastActionSummary: 'Flagged 0 suspicious self-exchange attempts; human review required for actions.',
  },
];
