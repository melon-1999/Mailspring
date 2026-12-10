// The name the app shows to people. Identifiers, the data folder and the bundle keep the
// upstream name; see plans/rename-m-mail.md.
export const PRODUCT_NAME = 'M-Mail';

// "Mailspring ID", "Mailspring Pro" and "Mailspring Basic" name upstream's account and plans,
// which are not this app's, so they keep their name.
const UPSTREAM_NAME = /Mailspring(?![ -](?:ID|Pro|Basic)\b)/g;

// Texts and their translations in app/lang are shared with upstream and say "Mailspring".
// Replacing the name on the way out keeps those files mergeable.
export function withProductName(text: string): string {
  return text.includes('Mailspring') ? text.replace(UPSTREAM_NAME, PRODUCT_NAME) : text;
}
