/**
 * Gmail sorts the inbox into Primary, Promotions, Social and Updates on its servers and does not
 * expose the result over IMAP, so these tabs sort locally from what the synced messages carry.
 * The result is close to Gmail's but not the same.
 *
 * A thread belongs to the first category one of its received messages qualifies for:
 * - Social: sent from a social network's domain.
 * - Promotions: carries a List-Unsubscribe header (RFC 2369), which bulk senders must set, or
 *   comes from a marketing address (newsletter@, deals@, info@sales.example.com). The engine
 *   stores the header only for mail synced since it started reading it, so older newsletters
 *   need the address rule.
 * - Updates: sent from an automated address (no-reply, notifications, receipts, ...).
 * - Primary: everything else.
 */

export type InboxCategory = 'primary' | 'promotions' | 'social' | 'updates';

export const INBOX_CATEGORIES: InboxCategory[] = ['primary', 'promotions', 'social', 'updates'];

export const SOCIAL_DOMAINS = [
  'discord.com',
  'facebook.com',
  'facebookmail.com',
  'instagram.com',
  'linkedin.com',
  'mastodon.social',
  'meetup.com',
  'nextdoor.com',
  'pinterest.com',
  'quora.com',
  'reddit.com',
  'redditmail.com',
  'snapchat.com',
  'strava.com',
  'threads.net',
  'tiktok.com',
  'tumblr.com',
  'twitter.com',
  'x.com',
  'xing.com',
  'youtube.com',
];

export const MARKETING_LOCAL_PARTS = [
  'deals',
  'marketing',
  'news',
  'newsletter',
  'newsletters',
  'offers',
  'promo',
  'promotions',
  'sales',
  'shop',
];

/** Subdomains bulk senders mail from, e.g. newsletter.example.com or info@sales.example.com. */
export const MARKETING_SUBDOMAINS = [
  'deals',
  'marketing',
  'news',
  'newsletter',
  'offers',
  'promo',
  'sales',
];

export const AUTOMATED_LOCAL_PARTS = [
  'account',
  'accounts',
  'alert',
  'alerts',
  'billing',
  'donotreply',
  'do-not-reply',
  'do_not_reply',
  'invoice',
  'invoices',
  'no-reply',
  'no_reply',
  'noreply',
  'notification',
  'notifications',
  'notify',
  'order',
  'orders',
  'receipt',
  'receipts',
  'security',
  'shipping',
];

const SENDER_SQL = `lower(json_extract(\`M\`.\`data\`, '$.from[0].email'))`;

const sqlString = (value: string) => `'${value.replace(/'/g, "''")}'`;

// LIKE treats _ and % as wildcards, and no_reply holds a literal _.
const likeLiteral = (value: string) => value.replace(/[\\%_]/g, (c) => `\\${c}`);
const like = (pattern: string) => `${SENDER_SQL} LIKE ${sqlString(pattern)} ESCAPE '\\'`;

// An automated local part may carry a prefix or suffix: googleone-noreply@, receipts-de@,
// invoice+statements@, no_reply@.
const SEPARATORS = ['-', '_', '+', '.'];

function socialSQL() {
  return SOCIAL_DOMAINS.map(
    (d) => `${SENDER_SQL} LIKE ${sqlString(`%@${d}`)} OR ${SENDER_SQL} LIKE ${sqlString(`%.${d}`)}`
  ).join(' OR ');
}

function localPartSQL(parts: string[]) {
  return parts
    .map((part) => {
      const p = likeLiteral(part);
      const patterns = [`${p}@%`];
      for (const sep of SEPARATORS) {
        const q = likeLiteral(sep);
        patterns.push(`${p}${q}%@%`, `%${q}${p}@%`);
      }
      return patterns.map(like).join(' OR ');
    })
    .join(' OR ');
}

function subdomainSQL(labels: string[]) {
  return labels
    .map((label) => {
      const l = likeLiteral(label);
      return [`%@${l}.%.%`, `%@%.${l}.%.%`].map(like).join(' OR ');
    })
    .join(' OR ');
}

function promotionsSQL() {
  return [
    `json_extract(\`M\`.\`data\`, '$.hListUnsub') IS NOT NULL`,
    localPartSQL(MARKETING_LOCAL_PARTS),
    subdomainSQL(MARKETING_SUBDOMAINS),
  ].join(' OR ');
}

function updatesSQL() {
  return localPartSQL(AUTOMATED_LOCAL_PARTS);
}

// A correlated EXISTS per thread uses the Message(threadId, date) index, so its cost follows
// the threads the inbox query reads, not the size of the Message table.
function anyReceivedMessage(threadTable: string, condition: string) {
  return `EXISTS (SELECT 1 FROM \`Message\` AS \`M\` WHERE \`M\`.\`threadId\` = \`${threadTable}\`.\`id\` AND \`M\`.\`draft\` = 0 AND (${condition}))`;
}

export function whereSQLForCategory(category: InboxCategory, threadTable = 'Thread') {
  const social = anyReceivedMessage(threadTable, socialSQL());
  const promotions = anyReceivedMessage(threadTable, promotionsSQL());
  const updates = anyReceivedMessage(threadTable, updatesSQL());

  switch (category) {
    case 'social':
      return social;
    case 'promotions':
      return `(${promotions} AND NOT ${social})`;
    case 'updates':
      return `(${updates} AND NOT ${promotions} AND NOT ${social})`;
    case 'primary':
      return `(NOT ${social} AND NOT ${promotions} AND NOT ${updates})`;
  }
}

interface SenderInfo {
  fromEmail?: string;
  listUnsubscribe?: string;
}

const domainOf = (email: string) => email.slice(email.lastIndexOf('@') + 1);
const localPartOf = (email: string) => email.slice(0, email.lastIndexOf('@'));

const matchesLocalPart = (local: string, parts: string[]) =>
  parts.some(
    (p) =>
      local === p ||
      SEPARATORS.some((sep) => local.startsWith(`${p}${sep}`) || local.endsWith(`${sep}${p}`))
  );

/** The same rules as the SQL, for one thread's received messages. */
export function categoryForMessages(messages: SenderInfo[]): InboxCategory {
  const emails = messages.map((m) => (m.fromEmail || '').toLowerCase());
  const isSocial = emails.some((e) => {
    const domain = domainOf(e);
    return SOCIAL_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`));
  });
  if (isSocial) {
    return 'social';
  }
  const isMarketing = emails.some(
    (e) =>
      matchesLocalPart(localPartOf(e), MARKETING_LOCAL_PARTS) ||
      domainOf(e)
        .split('.')
        .slice(0, -2)
        .some((label) => MARKETING_SUBDOMAINS.includes(label))
  );
  if (isMarketing || messages.some((m) => m.listUnsubscribe)) {
    return 'promotions';
  }
  const isAutomated = emails.some((e) => matchesLocalPart(localPartOf(e), AUTOMATED_LOCAL_PARTS));
  return isAutomated ? 'updates' : 'primary';
}
