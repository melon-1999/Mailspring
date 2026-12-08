import { localized } from 'mailspring-exports';

export type UnsubscribeMethod = 'one-click' | 'mailto' | 'web' | 'body-link';

function detailFor(method: UnsubscribeMethod, sender: string) {
  switch (method) {
    case 'one-click':
      return localized('%@ will be asked to stop sending you email.', sender);
    case 'mailto':
      return localized('A draft asking %@ to remove you from the list opens.', sender);
    default:
      return localized("The sender's unsubscribe page opens in your browser.");
  }
}

/**
 * Asks before unsubscribing, as Gmail does. One-click sends a POST that cannot be taken back;
 * the other methods only open a draft or a page, but the user should still have chosen to.
 */
export function confirmUnsubscribe(sender: string, method: UnsubscribeMethod) {
  const chosen = require('@electron/remote').dialog.showMessageBoxSync(AppEnv.getCurrentWindow(), {
    type: 'question',
    message: sender ? localized('Unsubscribe from %@?', sender) : localized('Unsubscribe?'),
    detail: detailFor(method, sender || localized('The sender')),
    buttons: [localized('Cancel'), localized('Unsubscribe')],
    defaultId: 1,
    cancelId: 0,
  });
  return chosen === 1;
}
