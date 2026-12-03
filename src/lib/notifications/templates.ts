export type ExNotificationKey =
  | 'new_ex'
  | 'new_offer'
  | 'old_ex'
  | 'counteroffer'
  | 'match'
  | 'completed'
  | 'new_listing'
  | 'preferred_match'
  | 'exp_points'
  | 'ex_points'
  | 'return'
  | 'community'
  | 'business'
  | 'school'
  | 'vault_approved'
  | 'vault_received'
  | 'vault_allocated';

export interface NotificationTemplate {
  key: ExNotificationKey;
  title: string;
  body: string;
}

export const EX_NOTIFICATION_TEMPLATES: Record<ExNotificationKey, NotificationTemplate> = {
  new_ex: {
    key: 'new_ex',
    title: 'New Exchange Offer!',
    body: 'Someone has sent you a new exchange proposal.',
  },
  new_offer: {
    key: 'new_offer',
    title: 'New Exchange Proposal',
    body: 'Someone has a new exchange proposal for you.',
  },
  old_ex: {
    key: 'old_ex',
    title: 'New Offer From a Past Partner',
    body: 'Someone you previously connected with has made a new exchange offer!',
  },
  counteroffer: {
    key: 'counteroffer',
    title: 'Exchange Counteroffer',
    body: 'Things are moving! You have received a counteroffer on your exchange proposal.',
  },
  match: {
    key: 'match',
    title: 'Exchange Match',
    body: 'A new exchange opportunity matches your interests.',
  },
  completed: {
    key: 'completed',
    title: 'Exchange Complete!',
    body: "It's official! Both parties have confirmed your completed exchange.",
  },
  new_listing: {
    key: 'new_listing',
    title: 'Wishlist Alert',
    body: "Someone just listed something you've been looking for.",
  },
  preferred_match: {
    key: 'preferred_match',
    title: 'Preferred Match',
    body: 'Something matching your exchange preferences just arrived.',
  },
  exp_points: {
    key: 'exp_points',
    title: 'ExP Earned!',
    body: 'Congratulations! Your completed exchange earned you {{points}} ExP.',
  },
  ex_points: {
    key: 'ex_points',
    title: 'ExP Earned!',
    body: 'Congratulations! Your completed exchange earned you {{points}} ExP.',
  },
  return: {
    key: 'return',
    title: 'New Exchanges Waiting',
    body: 'There are new exchange opportunities waiting in your community.',
  },
  community: {
    key: 'community',
    title: 'Community Buzz',
    body: 'Your exchange community is buzzing. New opportunities are waiting.',
  },
  business: {
    key: 'business',
    title: 'Business Exchange Partner',
    body: 'Your business could have a new exchange partner.',
  },
  school: {
    key: 'school',
    title: 'EX Changeable School',
    body: 'Your school community has new exchange opportunities.',
  },
  vault_approved: {
    key: 'vault_approved',
    title: 'Exchange Vault Submission Approved',
    body: 'Your item submission ({{ref}}) is approved for physical intake. Follow drop-off instructions.',
  },
  vault_received: {
    key: 'vault_received',
    title: 'Item Received in Exchange Vault',
    body: 'Your item ({{inventoryId}}) has been physically received, inspected, and stored in the Exchange Vault.',
  },
  vault_allocated: {
    key: 'vault_allocated',
    title: 'Vault Item Allocated to EX Changeable Event',
    body: 'Your Vault item ({{inventoryId}}) has been selected for display at an upcoming EX Changeable event!',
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
