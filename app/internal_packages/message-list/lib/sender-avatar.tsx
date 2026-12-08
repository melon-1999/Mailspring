import React from 'react';
import { Contact, Utils } from 'mailspring-exports';

export const SENDER_AVATARS_CONFIG_KEY = 'core.reading.senderAvatars';

export function showSenderAvatars() {
  return AppEnv.config.get(SENDER_AVATARS_CONFIG_KEY) !== false;
}

/**
 * The first letter of the sender's first name, which Contact reads from "Bowe, Lilian" and
 * "Mike via LinkedIn" as well, or of the address when there is no name.
 */
export function avatarInitial(contact?: Contact) {
  if (!contact) {
    return '?';
  }
  const source = `${contact.firstName()}${contact.email || ''}`;
  const letter = Array.from(source).find((c) => /[\p{L}\p{N}]/u.test(c));
  return letter ? letter.toLocaleUpperCase() : '?';
}

/**
 * A round badge with the sender's initial, colored by address as on the Contacts page. It draws
 * no remote picture: looking one up (Gravatar, Clearbit) would tell a third party whose mail is
 * being read.
 */
export const SenderAvatar: React.FC<{ contact?: Contact }> = ({ contact }) => (
  <div
    className="sender-avatar"
    aria-hidden="true"
    style={{ backgroundColor: `hsl(${Utils.hueForString(contact && contact.email)}, 50%, 45%)` }}
  >
    {avatarInitial(contact)}
  </div>
);
