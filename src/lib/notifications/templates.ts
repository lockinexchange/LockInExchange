export type ExNotificationKey =
  | 'new_ex'
  | 'new_offer'
  | 'old_ex'
  | 'counteroffer'
  | 'match'
  | 'completed'
  | 'new_listing'
  | 'preferred_match'
  | 'ex_points'
  | 'return'
  | 'community'
  | 'business'
  | 'school';

export interface NotificationTemplate {
  key: ExNotificationKey;
  title: string;
  body: string;
}

export const EX_NOTIFICATION_TEMPLATES: Record<ExNotificationKey, NotificationTemplate> = {
  new_ex: {
    key: 'new_ex',
    title: 'New EX!',
    body: 'Your new EX is sending you an offer!',
  },
  new_offer: {
    key: 'new_offer',
    title: 'New EX Proposal',
    body: 'Someone has a new EX proposal for you.',
  },
  old_ex: {
    key: 'old_ex',
    title: 'Your Old EX is Back',
    body: 'Your old EX has made a new offer!',
  },
  counteroffer: {
    key: 'counteroffer',
    title: 'EX Counteroffer',
    body: 'Things are getting interesting. Your EX has a counteroffer.',
  },
  match: {
    key: 'match',
    title: 'Exchange Match',
    body: 'Looks like you two have something in common. A new exchange match is waiting.',
  },
  completed: {
    key: 'completed',
    title: 'EX Locked In!',
    body: "It's official! You and your EX have successfully locked in an exchange.",
  },
  new_listing: {
    key: 'new_listing',
    title: 'Wishlist Alert',
    body: "Someone just listed something you've been looking for.",
  },
  preferred_match: {
    key: 'preferred_match',
    title: 'Preferred EX Match',
    body: 'Your next EX might be waiting. Something matching your wishlist just arrived.',
  },
  ex_points: {
    key: 'ex_points',
    title: 'EXs Earned!',
    body: 'Congratulations! Your exchange earned you {{points}} EXs.',
  },
  return: {
    key: 'return',
    title: 'Missing Your EX?',
    body: 'Missing your EX? There are new exchange opportunities waiting.',
  },
  community: {
    key: 'community',
    title: 'EX Community Buzz',
    body: 'Your EX community is buzzing. New opportunities are waiting.',
  },
  business: {
    key: 'business',
    title: 'Business EX Partner',
    body: 'Your business could have a new EX partner.',
  },
  school: {
    key: 'school',
    title: 'EX Changeable School',
    body: 'Your school community has new exchange opportunities.',
  },
};

export function renderExNotification(
  key: ExNotificationKey,
  vars: Record<string, string | number> = {}
): { title: string; body: string } {
  const tpl = EX_NOTIFICATION_TEMPLATES[key];
  let body = tpl.body;
  for (const [k, v] of Object.entries(vars)) {
    body = body.replaceAll(`{{${k}}}`, String(v));
  }
  return { title: tpl.title, body };
}
