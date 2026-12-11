// The name the app shows to people, kept in one place so it can differ from upstream's.
// It has to stay "Mailspring" while the app ships upstream's prebuilt sync engine: that
// binary exits at once unless the path of its executable contains "mailspring", and a
// packaged app's path carries this name (Mailspring-Sync, MailSync/main.cpp).
export const PRODUCT_NAME = 'Mailspring';

// "Mailspring ID", "Mailspring Pro" and "Mailspring Basic" name upstream's account and plans,
// which are not this app's, so they keep their name whatever the app is called.
const UPSTREAM_NAME = /Mailspring(?![ -](?:ID|Pro|Basic)\b)/g;

// Texts and their translations in app/lang are shared with upstream and say "Mailspring".
// Replacing the name on the way out keeps those files mergeable.
export function withProductName(text: string, name: string = PRODUCT_NAME): string {
  if (name === 'Mailspring' || !text.includes('Mailspring')) return text;
  return text.replace(UPSTREAM_NAME, name);
}
