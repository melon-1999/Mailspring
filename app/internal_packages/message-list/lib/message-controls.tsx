/* eslint global-require: 0 */

import React from 'react';
import {
  localized,
  Actions,
  TaskQueue,
  GetMessageRFC2822Task,
  ChangeFolderTask,
  ChangeUnreadTask,
  ChangeLabelsTask,
  CategoryStore,
  MailRulesStore,
  EmlUtils,
  Thread,
  Message,
  ComponentRegistry,
} from 'mailspring-exports';
import { RetinaImg, ButtonDropdown, Menu } from 'mailspring-component-kit';
import { developerToolsAvailable } from '../../../src/developer-tools';

interface MessageControlsProps {
  thread: Thread;
  message: Message;
}

interface MenuAction {
  name: string;
  image?: string;
  url?: string;
  select: () => void;
}
type MenuDivider = { divider: string };
type MenuEntry = MenuAction | MenuDivider;

const isDivider = (item: MenuEntry): item is MenuDivider => 'divider' in item;

/** A plugin's entry in the message menu, registered with the role MessageActionMenuItem. */
interface MessageActionMenuItem {
  getMenuItem: (
    props: MessageControlsProps
  ) => { label: string; click: () => void; image?: string; url?: string } | null;
}

export default class MessageControls extends React.Component<MessageControlsProps> {
  static displayName = 'MessageControls';

  _replyItems(): MenuAction[] {
    const reply = {
      name: localized('Reply'),
      image: 'ic-dropdown-reply.png',
      select: this._onReply,
    };
    const replyAll = {
      name: localized('Reply All'),
      image: 'ic-dropdown-replyall.png',
      select: this._onReplyAll,
    };
    if (!this.props.message.canReplyAll()) {
      return [reply];
    }
    const defaultReplyType = AppEnv.config.get('core.sending.defaultReplyType');
    return defaultReplyType === 'reply-all' ? [replyAll, reply] : [reply, replyAll];
  }

  /**
   * The "more" menu, grouped as Gmail groups it: reply and forward; delete, unread and importance; spam;
   * then filtering, plugin actions such as Translate, printing, downloading and the original.
   * Gmail's block and report entries need Google's servers, so they have no counterpart here.
   */
  _menuEntries(): MenuEntry[] {
    const [, ...otherReplies] = this._replyItems();
    const pluginItems = (
      ComponentRegistry.findComponentsMatching({
        role: 'MessageActionMenuItem',
      }) as unknown as MessageActionMenuItem[]
    )
      .map((Item) => Item.getMenuItem(this.props))
      .filter(Boolean)
      .map((item) => ({ name: item.label, image: item.image, url: item.url, select: item.click }));

    const entries: MenuEntry[] = [
      ...otherReplies,
      { name: localized('Forward'), image: 'ic-dropdown-forward.png', select: this._onForward },
      { divider: 'divider-1' },
      { name: localized('Delete'), image: 'toolbar-trash.png', select: this._onTrash },
      {
        name: localized('Mark as Unread'),
        image: 'toolbar-markasunread.png',
        select: this._onMarkUnread,
      },
      ...this._importanceItems(),
      { divider: 'divider-2' },
      { name: localized('Mark as Spam'), image: 'toolbar-spam.png', select: this._onMarkSpam },
      { divider: 'divider-3' },
      {
        name: localized('Filter messages like these'),
        image: 'searchloupe.png',
        select: this._onFilterLikeThis,
      },
      ...pluginItems,
      { name: localized('Print Thread'), image: 'print.png', select: this._onPrint },
      {
        name: localized('Download as .eml'),
        image: 'toolbar-download.png',
        select: this._onDownloadEml,
      },
      {
        name: localized('Show Original'),
        image: 'ic-dropdown-whitespace.png',
        select: this._onShowOriginal,
      },
    ];
    if (AppEnv.inDevMode()) {
      entries.push(
        { divider: 'divider-4' },
        { name: localized('Log Data'), select: this._onLogData },
        { name: localized('Copy Debug Info to Clipboard'), select: this._onCopyToClipboard }
      );
    }
    return entries;
  }

  /**
   * Importance is a label on the whole conversation, as in Gmail, so the entry toggles it for the
   * thread. Accounts without an important label (non-Gmail) get no entry.
   */
  _importanceItems(): MenuAction[] {
    const { thread } = this.props;
    const important = CategoryStore.getCategoryByRole(thread.accountId, 'important');
    if (!important) {
      return [];
    }
    const isImportant = (thread.labels || []).some((l) => l.id === important.id);
    return [
      {
        name: isImportant ? localized('Mark as Not Important') : localized('Mark as Important'),
        image: 'important.png',
        select: () =>
          Actions.queueTask(
            new ChangeLabelsTask({
              labelsToAdd: isImportant ? [] : [important],
              labelsToRemove: isImportant ? [important] : [],
              threads: [thread],
              source: 'Message Menu',
            })
          ),
      },
    ];
  }

  _dropdownMenu(entries: MenuEntry[]) {
    const itemContent = (item: MenuEntry) => {
      if (isDivider(item)) {
        return <Menu.Item key={item.divider} divider />;
      }
      return (
        <span>
          {item.image || item.url ? (
            <RetinaImg name={item.image} url={item.url} mode={RetinaImg.Mode.ContentIsMask} />
          ) : null}
          &nbsp;&nbsp;{item.name}&nbsp;&nbsp;
        </span>
      );
    };

    return (
      <Menu
        items={entries}
        itemKey={(item: MenuEntry) => (isDivider(item) ? item.divider : item.name)}
        itemContent={itemContent}
        onSelect={(item: MenuEntry) => !isDivider(item) && item.select()}
      />
    );
  }

  _onTrash = () => {
    const { message } = this.props;
    const folder = CategoryStore.getTrashCategory(message.accountId);
    if (!folder) return;
    Actions.queueTask(
      new ChangeFolderTask({ folder, messages: [message], source: 'Message Menu' })
    );
  };

  _onMarkUnread = () => {
    const { message } = this.props;
    Actions.queueTask(
      new ChangeUnreadTask({ unread: true, messages: [message], source: 'Message Menu' })
    );
  };

  _onMarkSpam = () => {
    const { message } = this.props;
    const folder = CategoryStore.getSpamCategory(message.accountId);
    if (!folder) return;
    Actions.queueTask(
      new ChangeFolderTask({ folder, messages: [message], source: 'Message Menu' })
    );
  };

  // A new mail rule matching this sender, opened in Preferences so the user picks what it does.
  _onFilterLikeThis = () => {
    const { message } = this.props;
    const from = message.from && message.from[0];
    if (!from) return;
    const rule = MailRulesStore.defaultRule(message.accountId);
    rule.name = from.displayName({ compact: false });
    rule.conditions = [{ ...rule.conditions[0], templateKey: 'from', value: from.email }];
    Actions.addMailRule(rule);
    Actions.switchPreferencesTab('Mail Rules', { itemId: rule.id });
    Actions.openPreferences();
  };

  _onPrint = () => {
    AppEnv.commands.dispatch('core:print-thread');
  };

  _onReply = () => {
    const { thread, message } = this.props;
    Actions.composeReply({
      thread,
      message,
      type: 'reply',
      behavior: 'prefer-existing-if-pristine',
    });
  };

  _onReplyAll = () => {
    const { thread, message } = this.props;
    Actions.composeReply({
      thread,
      message,
      type: 'reply-all',
      behavior: 'prefer-existing-if-pristine',
    });
  };

  _onForward = () => {
    const { thread, message } = this.props;
    Actions.composeForward({ thread, message });
  };

  _onDownloadEml = () => {
    const { message } = this.props;
    const defaultFilename = EmlUtils.defaultEmlFilename(message.subject);

    AppEnv.showSaveDialog(
      { defaultPath: defaultFilename, title: localized('Save Email') },
      async (savePath: string) => {
        if (!savePath) return;
        const task = new GetMessageRFC2822Task({
          messageId: message.id,
          accountId: message.accountId,
          filepath: savePath,
        });
        Actions.queueTask(task);
        await TaskQueue.waitForPerformRemote(task);
      }
    );
  };

  _onShowOriginal = async () => {
    const { message } = this.props;
    const filepath = require('path').join(
      require('@electron/remote').app.getPath('temp'),
      message.id
    );
    const task = new GetMessageRFC2822Task({
      messageId: message.id,
      accountId: message.accountId,
      filepath,
    });
    Actions.queueTask(task);
    await TaskQueue.waitForPerformRemote(task);

    // The task can reach "complete" status even when it failed remotely (eg.
    // the message could not be fetched from the server), in which case the
    // file is never written. Verify it exists before trying to display it.
    if (!require('fs').existsSync(filepath)) {
      AppEnv.showErrorDialog(
        localized('Could not retrieve the original message. Please try again.')
      );
      return;
    }

    const { BrowserWindow } = require('@electron/remote');
    const win = new BrowserWindow({
      width: 800,
      height: 600,
      title: `${message.subject} - RFC822`,
      webPreferences: {
        javascript: false,
        nodeIntegration: false,
        devTools: developerToolsAvailable(),
      },
    });
    win.loadURL(`file://${filepath}`).catch((err: Error) => {
      console.error('Show Original window failed to load:', err);
    });
  };

  _onLogData = () => {
    console.log(this.props.message);
    (window as any).__message = this.props.message;
    (window as any).__thread = this.props.thread;
    console.log('Also now available in window.__message and window.__thread');
  };

  _onCopyToClipboard = () => {
    const { message, thread } = this.props;
    const data = `
      AccountID: ${message.accountId}
      Message ID: ${message.id}
      Message Metadata: ${JSON.stringify(message.pluginMetadata, null, '  ')}
      Thread ID: ${thread.id}
      Thread Metadata: ${JSON.stringify(thread.pluginMetadata, null, '  ')}
    `;
    require('@electron/remote').clipboard.writeText(data);
  };

  render() {
    const [primary] = this._replyItems();
    return (
      <div className="message-actions-wrap" onClick={(e) => e.stopPropagation()}>
        <ButtonDropdown
          primaryItem={<RetinaImg name={primary.image} mode={RetinaImg.Mode.ContentIsMask} />}
          primaryTitle={primary.name}
          primaryClick={primary.select}
          secondaryItem={
            <RetinaImg name="message-actions-ellipsis.png" mode={RetinaImg.Mode.ContentIsMask} />
          }
          closeOnMenuClick
          menu={this._dropdownMenu(this._menuEntries())}
        />
      </div>
    );
  }
}
