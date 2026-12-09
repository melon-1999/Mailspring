import React from 'react';
import { Disposable } from 'rx-core';
import {
  localized,
  Actions,
  DatabaseStore,
  DateUtils,
  FocusedPerspectiveStore,
  Message,
  Rx,
  SyncbackMetadataTask,
} from 'mailspring-exports';

const SEND_LATER_ID = 'send-later';

function scheduledDate(draft: Message): Date | null {
  const metadata = draft.metadataForPluginId(SEND_LATER_ID);
  return (metadata && metadata.expiration) || null;
}

/** Scheduled drafts first, soonest on top; then the others, newest on top. */
function sortTime(draft: Message) {
  const scheduled = scheduledDate(draft);
  return scheduled ? scheduled.getTime() - Number.MAX_SAFE_INTEGER : -draft.date.getTime();
}

/** Asks before taking a draft off the schedule, with a native dialog like unsubscribing does. */
function confirmUnschedule(draft: Message) {
  const chosen = require('@electron/remote').dialog.showMessageBoxSync(AppEnv.getCurrentWindow(), {
    type: 'question',
    message: localized('Unschedule this message?'),
    detail: localized(
      '"%@" will not be sent. It stays in your drafts.',
      draft.subject || localized('(No Subject)')
    ),
    buttons: [localized('Keep Scheduled'), localized('Unschedule Send')],
    defaultId: 1,
    cancelId: 0,
  });
  return chosen === 1;
}

function showsDrafts() {
  return !!(FocusedPerspectiveStore.current() as { drafts?: boolean }).drafts;
}

interface DraftsBarState {
  visible: boolean;
  drafts: Message[];
}

/**
 * Drafts the rows of the Drafts view cannot show or explain, above those rows: a new draft has no
 * conversation until the sync engine gives it one, so the thread list leaves it out, and a draft
 * waiting for "Send Later" needs its time and a way to unschedule it.
 */
export default class DraftsBar extends React.Component<Record<string, unknown>, DraftsBarState> {
  static displayName = 'DraftsBar';
  static containerRequired = false;

  state: DraftsBarState = { visible: showsDrafts(), drafts: [] };

  _subscription: Disposable = null;
  _unlistenPerspective: () => void = null;

  componentDidMount() {
    this._unlistenPerspective = FocusedPerspectiveStore.listen(this._onPerspectiveChanged);
    this._subscribe();
  }

  componentWillUnmount() {
    if (this._unlistenPerspective) this._unlistenPerspective();
    if (this._subscription) this._subscription.dispose();
  }

  _onPerspectiveChanged = () => {
    this.setState({ visible: showsDrafts() });
    this._subscribe();
  };

  _subscribe() {
    if (this._subscription) this._subscription.dispose();
    this._subscription = null;
    if (!showsDrafts()) {
      this.setState({ drafts: [] });
      return;
    }

    const query = DatabaseStore.findAll<Message>(Message)
      .where(Message.attributes.draft.equal(true))
      .where(Message.attributes.accountId.in(FocusedPerspectiveStore.current().accountIds));

    this._subscription = Rx.Observable.fromQuery(query).subscribe((all: Message[]) => {
      const drafts = all.filter((d) => scheduledDate(d) || !d.threadId);
      drafts.sort((a, b) => sortTime(a) - sortTime(b));
      this.setState({ drafts });
    });
  }

  _onOpen = (draft: Message) => {
    Actions.composePopoutDraft(draft.headerMessageId);
  };

  _onUnschedule = (event: React.MouseEvent, draft: Message) => {
    event.stopPropagation();
    if (!confirmUnschedule(draft)) {
      return;
    }
    Actions.queueTask(
      SyncbackMetadataTask.forSaving({
        model: draft,
        pluginId: SEND_LATER_ID,
        value: { expiration: null },
      })
    );
  };

  render() {
    const { visible, drafts } = this.state;
    if (!visible || drafts.length === 0) {
      return false;
    }
    return (
      <div className="drafts-bar">
        {drafts.map((draft) => {
          const recipients = draft.to.map((c) => c.displayName()).join(', ');
          return (
            <div
              key={draft.id}
              className="draft"
              title={localized('Edit Message')}
              onClick={() => this._onOpen(draft)}
            >
              <span className="recipients">
                {recipients ? `${localized('To')}: ${recipients}` : localized('No Recipients')}
              </span>
              <span className="subject">{draft.subject || localized('(No Subject)')}</span>
              {scheduledDate(draft) ? (
                <>
                  <span className="time">
                    {localized('Scheduled for %@', DateUtils.dateTimeString(scheduledDate(draft)))}
                  </span>
                  <button
                    className="btn"
                    tabIndex={-1}
                    onClick={(event) => this._onUnschedule(event, draft)}
                  >
                    {localized('Unschedule Send')}
                  </button>
                </>
              ) : (
                <span className="time">{DateUtils.shortTimeString(draft.date)}</span>
              )}
            </div>
          );
        })}
      </div>
    );
  }
}
