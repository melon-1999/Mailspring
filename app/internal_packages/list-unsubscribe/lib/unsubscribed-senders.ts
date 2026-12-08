import React from 'react';

const STORAGE_KEY = 'list-unsubscribe.unsubscribed-senders';

type Listener = () => void;
const listeners = new Set<Listener>();

/**
 * Senders the user unsubscribed from with one-click, kept on this machine only. The sender's
 * server offers no way to ask later whether an address is still subscribed and the message keeps
 * its List-Unsubscribe header, so without this the link and the thread list chip would offer
 * unsubscribing again. Mailto and web unsubscribes are not recorded: they only open a draft or a
 * page, and the app cannot tell whether the user finished there.
 *
 * Stored in localStorage, which every window shares; the `storage` event tells the other windows.
 */
function read(): Record<string, number> {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') || {};
  } catch (err) {
    return {};
  }
}

const normalize = (email: string) => (email || '').trim().toLowerCase();

export function isUnsubscribed(email: string) {
  const key = normalize(email);
  return !!key && !!read()[key];
}

export function markUnsubscribed(email: string) {
  const key = normalize(email);
  if (!key) {
    return;
  }
  const senders = read();
  senders[key] = Date.now();
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(senders));
  listeners.forEach((fn) => fn());
}

export function onUnsubscribedChange(fn: Listener) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) fn();
  };
  listeners.add(fn);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}

export function useIsUnsubscribed(email: string) {
  const [value, setValue] = React.useState(() => isUnsubscribed(email));
  React.useEffect(() => {
    setValue(isUnsubscribed(email));
    return onUnsubscribedChange(() => setValue(isUnsubscribed(email)));
  }, [email]);
  return value;
}

export const UNSUBSCRIBED_SENDERS_STORAGE_KEY = STORAGE_KEY;
