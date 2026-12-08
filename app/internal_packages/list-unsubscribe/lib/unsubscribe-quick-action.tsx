import React from 'react';
import { localized, Message, Thread } from 'mailspring-exports';
import {
  UnsubscribeOption,
  parseListUnsubscribeHeader,
  supportsOneClick,
  getBestUnsubscribeOption,
  performOneClickUnsubscribe,
  performMailtoUnsubscribe,
  performWebUnsubscribe,
} from './unsubscribe-service';
import { confirmUnsubscribe } from './confirm-unsubscribe';
import { markUnsubscribed, useIsUnsubscribed } from './unsubscribed-senders';

type HeaderMethod = 'one-click' | 'mailto' | 'web';
type ChipState = 'idle' | 'loading' | 'success';

interface HeaderUnsubscribe {
  option: UnsubscribeOption;
  method: HeaderMethod;
  sender: string;
  senderEmail: string;
}

/**
 * Only the List-Unsubscribe header is used here: thread list rows load messages without their
 * bodies, so the body-link fallback of the message view is not available.
 */
function headerUnsubscribeFor(thread: Thread & { __messages?: Message[] }) {
  const messages = (thread.__messages || []).filter((m) => !m.draft && m.listUnsubscribe);
  const latest = messages[messages.length - 1];
  if (!latest) {
    return null;
  }
  const best = getBestUnsubscribeOption(
    parseListUnsubscribeHeader(latest.listUnsubscribe),
    supportsOneClick(latest.listUnsubscribePost)
  );
  if (!best) {
    return null;
  }
  const from = latest.from && latest.from[0];
  const sender = from ? from.displayName({ compact: false }) : '';
  return { ...best, sender, senderEmail: from ? from.email : '' } as HeaderUnsubscribe;
}

// Mailto opens a draft and web opens the browser; both leave the final step to the user, so
// only one-click, which cannot be taken back, is confirmed here.
export const UnsubscribeQuickAction: React.FC<{ thread: Thread }> = ({ thread }) => {
  const [chipState, setState] = React.useState<ChipState>('idle');
  const mounted = React.useRef(true);
  React.useEffect(
    () => () => {
      mounted.current = false;
    },
    []
  );

  const unsubscribe = headerUnsubscribeFor(thread);
  const remembered = useIsUnsubscribed(unsubscribe ? unsubscribe.senderEmail : '');
  if (!unsubscribe) {
    return <span />;
  }
  const state = remembered && chipState === 'idle' ? 'success' : chipState;

  const onClick = async (event: React.MouseEvent | React.KeyboardEvent) => {
    event.stopPropagation();
    if (state !== 'idle') {
      return;
    }
    const { option, method, sender } = unsubscribe;
    if (method === 'mailto') {
      performMailtoUnsubscribe(option.uri);
      return;
    }
    if (method === 'web') {
      performWebUnsubscribe(option.uri);
      return;
    }
    if (!confirmUnsubscribe(sender, 'one-click')) {
      return;
    }
    setState('loading');
    const result = await performOneClickUnsubscribe(option.uri);
    if (!mounted.current) {
      return;
    }
    if (result.success) {
      markUnsubscribed(unsubscribe.senderEmail);
      setState('success');
    } else {
      setState('idle');
      AppEnv.showErrorDialog({
        title: localized('Unsubscribe failed'),
        message: result.error || localized('Unsubscribe failed'),
      });
    }
  };

  const text =
    state === 'loading'
      ? localized('Unsubscribing...')
      : state === 'success'
        ? localized('Unsubscribed')
        : localized('Unsubscribe');

  return (
    <div
      role="button"
      tabIndex={0}
      title={text}
      style={{ order: -10 }}
      className={`btn action-unsubscribe-chip unsubscribe-chip-${state}`}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(e);
        }
      }}
    >
      {text}
    </div>
  );
};
UnsubscribeQuickAction.displayName = 'UnsubscribeQuickAction';
