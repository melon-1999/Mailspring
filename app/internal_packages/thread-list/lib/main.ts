import { ComponentRegistry, WorkspaceStore } from 'mailspring-exports';

import ThreadList from './thread-list';
import ThreadListToolbar from './thread-list-toolbar';
import ThreadListVertical from './thread-list-vertical';
import ThreadListEmptyFolderBar from './thread-list-empty-folder-bar';
import ThreadListHeaderBar from './thread-list-header-bar';
import InboxTabsBar from './inbox-tabs/inbox-tabs-bar';
import DraftsBar from './drafts-bar';
import MessageListToolbar from './message-list-toolbar';
import SelectedItemsStack from './selected-items-stack';
import * as ThreadPermalinkHandler from './thread-permalink-handler';
import { UnreadViewOptionsButton } from './unread-view-options';

import { UpButton, DownButton, MoveButtons, FlagButtons } from './thread-toolbar-buttons';

export function activate() {
  ThreadPermalinkHandler.activate();

  ComponentRegistry.register(ThreadListEmptyFolderBar, {
    location: WorkspaceStore.Location.ThreadList,
  });

  // Rows have checkboxes only in list mode, so the select-all bar above them is list-only too.
  ComponentRegistry.register(ThreadListHeaderBar, {
    location: WorkspaceStore.Location.ThreadList,
    modes: ['list'],
  });

  // Below the select-all bar and above the rows, as in Gmail.
  ComponentRegistry.register(InboxTabsBar, {
    location: WorkspaceStore.Location.ThreadList,
    modes: ['split', 'list'],
  });

  ComponentRegistry.register(DraftsBar, {
    location: WorkspaceStore.Location.ThreadList,
    modes: ['split', 'list', 'splitVertical'],
  });

  ComponentRegistry.register(ThreadList, {
    location: WorkspaceStore.Location.ThreadList,
    role: 'ThreadList',
    modes: ['split', 'list'],
  });

  ComponentRegistry.register(ThreadListVertical, {
    location: WorkspaceStore.Location.ThreadList,
    modes: ['splitVertical'],
  });

  ComponentRegistry.register(SelectedItemsStack, {
    location: WorkspaceStore.Location.MessageList,
    modes: ['split'],
  });

  // Toolbars
  ComponentRegistry.register(ThreadListToolbar, {
    location: WorkspaceStore.Location.ThreadList.Toolbar,
    modes: ['list'],
  });

  // Shown only while the Unread view is open, next to the search bar.
  ComponentRegistry.register(UnreadViewOptionsButton, {
    location: WorkspaceStore.Location.ThreadList.Toolbar,
  });

  ComponentRegistry.register(MessageListToolbar, {
    location: WorkspaceStore.Location.MessageList.Toolbar,
  });

  ComponentRegistry.register(DownButton, {
    location: WorkspaceStore.Location.MessageList.Toolbar,
    modes: ['list'],
  });

  ComponentRegistry.register(UpButton, {
    location: WorkspaceStore.Location.MessageList.Toolbar,
    modes: ['list'],
  });

  ComponentRegistry.register(MoveButtons, {
    role: 'ThreadActionsToolbarButton',
  });

  ComponentRegistry.register(FlagButtons, {
    role: 'ThreadActionsToolbarButton',
  });
}

export function deactivate() {
  ComponentRegistry.unregister(ThreadListHeaderBar);
  ComponentRegistry.unregister(InboxTabsBar);
  ComponentRegistry.unregister(DraftsBar);
  ComponentRegistry.unregister(ThreadList);
  ComponentRegistry.unregister(SelectedItemsStack);
  ComponentRegistry.unregister(ThreadListToolbar);
  ComponentRegistry.unregister(UnreadViewOptionsButton);
  ComponentRegistry.unregister(MessageListToolbar);
  ComponentRegistry.unregister(MoveButtons);
  ComponentRegistry.unregister(FlagButtons);
  ComponentRegistry.unregister(UpButton);
  ComponentRegistry.unregister(DownButton);
}
