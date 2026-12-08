import React from 'react';
import { localized } from 'mailspring-exports';
import DraftListStore from './draft-list-store';
import {
  ThreadListHeaderBar,
  SelectAllState,
  SelectMenuItem,
} from '../../thread-list/lib/thread-list-header-bar';

// Drafts have no read or starred state, so the select menu offers only All and None.
const DRAFT_SELECT_MENU: SelectMenuItem[] = [
  { label: () => localized('All'), command: 'multiselect-list:select-all' },
  { label: () => localized('None'), command: 'multiselect-list:deselect-all' },
];

function currentSelectionState(): SelectAllState {
  const dataSource = DraftListStore.dataSource();
  if (!dataSource) {
    return 'none';
  }
  const selected = dataSource.selection.count();
  const loaded = dataSource.itemsCurrentlyInViewMatching(() => true).length;
  return selected === 0 ? 'none' : loaded > 0 && selected >= loaded ? 'all' : 'some';
}

/**
 * The thread list's select-all and refresh bar above the drafts, as Gmail shows it in every
 * folder. Like the thread list's container, it listens to the store for a new data source and to
 * the data source for selection changes.
 */
export default class DraftListHeaderBar extends React.Component<
  Record<string, unknown>,
  { selectionState: SelectAllState }
> {
  static displayName = 'DraftListHeaderBar';

  state = { selectionState: currentSelectionState() };

  _unlistenStore?: () => void;
  _unlistenDataSource?: () => void;

  componentDidMount() {
    this._unlistenStore = DraftListStore.listen(this._onDataSourceReplaced);
    this._onDataSourceReplaced();
  }

  componentWillUnmount() {
    this._unlistenStore?.();
    this._unlistenDataSource?.();
  }

  _onDataSourceReplaced = () => {
    this._unlistenDataSource?.();
    const dataSource = DraftListStore.dataSource();
    this._unlistenDataSource = dataSource ? dataSource.listen(this._onChange, this) : undefined;
    this._onChange();
  };

  _onChange = () => {
    this.setState({ selectionState: currentSelectionState() });
  };

  render() {
    return (
      <ThreadListHeaderBar
        selectionState={this.state.selectionState}
        total={0}
        selectMenu={DRAFT_SELECT_MENU}
      />
    );
  }
}
