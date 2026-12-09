import { Contact, DatabaseStore } from 'mailspring-exports';
import { parse, ContactBase } from '../../contacts/lib/ContactInfoMapping';

/**
 * What the user's address books know about an email address. Contacts the sync engine found
 * in mail (`source: 'mail'`) carry no details, so only address book entries are read.
 */
export async function findInAddressBooks(email: string): Promise<ContactBase | null> {
  if (!email) return null;

  const matches = await DatabaseStore.findAll<Contact>(Contact).where([
    Contact.attributes.email.equal(email),
    Contact.attributes.source.not('mail'),
  ]);
  const entry = matches.find((c) => c.info && Object.keys(c.info).length > 0);
  return entry ? parse(entry).data : null;
}
