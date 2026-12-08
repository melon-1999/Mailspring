import React from 'react';
import { WorkspaceStore, ComponentRegistry, Actions } from 'mailspring-exports';
import DraftList from './draft-list';
import DraftListToolbar from './draft-list-toolbar';
import DraftListHeaderBar from './draft-list-header-bar';
import ThreadSearchBar from '../../thread-search/lib/thread-search-bar';
import DraftListSendStatus from './draft-list-send-status';
import { DraftDeleteButton } from './draft-toolbar-buttons';

// Its own name, because the registry already holds the thread list's search bar as ThreadSearchBar.
const DraftSearchBar = () => React.createElement(ThreadSearchBar);
DraftSearchBar.displayName = 'DraftSearchBar';

export function activate() {
  WorkspaceStore.defineSheet('Drafts', { root: true }, { list: ['RootSidebar', 'DraftList'] });
  if (
    AppEnv.savedState.perspective &&
    AppEnv.savedState.perspective.type === 'DraftsMailboxPerspective'
  ) {
    Actions.selectRootSheet(WorkspaceStore.Sheet.Drafts);
  }

  ComponentRegistry.register(DraftListHeaderBar, {
    location: WorkspaceStore.Location.DraftList,
    modes: ['list'],
  });
  ComponentRegistry.register(DraftList, { location: WorkspaceStore.Location.DraftList });
  ComponentRegistry.register(DraftListToolbar, {
    location: WorkspaceStore.Location.DraftList.Toolbar,
  });
  // Gmail keeps the search field above the drafts too. The drafts location only exists once
  // defineSheet above has run, so thread-search cannot register its bar there itself.
  ComponentRegistry.register(DraftSearchBar, {
    location: WorkspaceStore.Location.DraftList.Toolbar,
  });
  ComponentRegistry.register(DraftDeleteButton, { role: 'DraftActionsToolbarButton' });
  ComponentRegistry.register(DraftListSendStatus, { role: 'DraftList:DraftStatus' });
}

export function deactivate() {
  ComponentRegistry.unregister(DraftListHeaderBar);
  ComponentRegistry.unregister(DraftList);
  ComponentRegistry.unregister(DraftListToolbar);
  ComponentRegistry.unregister(DraftSearchBar);
  ComponentRegistry.unregister(DraftDeleteButton);
  ComponentRegistry.unregister(DraftListSendStatus);
}
