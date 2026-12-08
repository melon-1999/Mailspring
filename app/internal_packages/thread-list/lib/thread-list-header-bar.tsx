import React from 'react';
import { RetinaImg } from 'mailspring-component-kit';
import { localized, FocusedPerspectiveStore, ThreadCountsStore } from 'mailspring-exports';
import ThreadListStore from './thread-list-store';

type SelectAllState = 'none' | 'some' | 'all';

export interface SelectMenuItem {
  label: () => string;
  command: string;
}

interface ThreadListHeaderBarProps {
  selectionState: SelectAllState;
  total: number;
  selectMenu?: SelectMenuItem[];
}

/**
 * The commands are the ones MultiselectList and ThreadList already handle for keyboard
 * shortcuts, so the bar selects exactly what Cmd+A, "* r" and friends select: the threads
 * loaded around the visible part of the list.
 */
const SELECT_MENU: SelectMenuItem[] = [
  { label: () => localized('All'), command: 'multiselect-list:select-all' },
  { label: () => localized('None'), command: 'multiselect-list:deselect-all' },
  { label: () => localized('Read'), command: 'thread-list:select-read' },
  { label: () => localized('Unread'), command: 'thread-list:select-unread' },
  { label: () => localized('Starred'), command: 'thread-list:select-starred' },
  { label: () => localized('Unstarred'), command: 'thread-list:select-unstarred' },
];

class ThreadListHeaderBar extends React.Component<ThreadListHeaderBarProps> {
  static displayName = 'ThreadListHeaderBar';

  _menuButton = React.createRef<HTMLDivElement>();

  _onToggleAll = () => {
    AppEnv.commands.dispatch(
      this.props.selectionState === 'none'
        ? 'multiselect-list:select-all'
        : 'multiselect-list:deselect-all'
    );
  };

  _onShowSelectMenu = () => {
    const { Menu } = require('@electron/remote');
    const menu = Menu.buildFromTemplate(
      (this.props.selectMenu || SELECT_MENU).map(({ label, command }) => ({
        label: label(),
        click: () => AppEnv.commands.dispatch(command),
      }))
    );
    const rect = this._menuButton.current.getBoundingClientRect();
    menu.popup({ x: Math.round(rect.left), y: Math.round(rect.bottom) });
  };

  _onRefresh = () => {
    AppEnv.mailsyncBridge.sendSyncMailNow();
  };

  render() {
    const { selectionState, total } = this.props;
    const checkboxLabel =
      selectionState === 'none' ? localized('Select All') : localized('Deselect All');

    return (
      <div className="thread-list-header-bar">
        <div className="select-all">
          <div
            role="checkbox"
            tabIndex={0}
            aria-checked={
              selectionState === 'all' ? true : selectionState === 'some' ? 'mixed' : false
            }
            aria-label={checkboxLabel}
            title={checkboxLabel}
            className={`select-all-checkbox select-all-${selectionState}`}
            onClick={this._onToggleAll}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this._onToggleAll();
              }
            }}
          >
            <div className="inner" />
          </div>
          <div
            ref={this._menuButton}
            role="button"
            tabIndex={0}
            aria-haspopup="menu"
            aria-label={localized('Select')}
            title={localized('Select')}
            className="select-menu-button"
            onClick={this._onShowSelectMenu}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this._onShowSelectMenu();
              }
            }}
          >
            <RetinaImg name="chevron-dropdown-native.png" mode={RetinaImg.Mode.ContentIsMask} />
          </div>
        </div>
        <div
          role="button"
          tabIndex={0}
          aria-label={localized('Sync New Mail Now')}
          title={localized('Sync New Mail Now')}
          className="refresh-button"
          onClick={this._onRefresh}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              this._onRefresh();
            }
          }}
        >
          <RetinaImg name="ic-refresh.png" mode={RetinaImg.Mode.ContentIsMask} />
        </div>
        <div className="spacer" />
        {total > 0 && (
          <div className="thread-count">
            {total === 1 ? localized('1 thread') : localized('%@ threads', total.toLocaleString())}
          </div>
        )}
      </div>
    );
  }
}

/**
 * The data source only knows how many threads it has loaded, so the total comes from the
 * per-folder counts the sync engine keeps. Search, Starred and Drafts have no folder behind
 * them and show no total.
 */
function totalForCurrentPerspective() {
  const perspective = FocusedPerspectiveStore.current();
  const categories = perspective ? perspective.categories() : [];
  if (categories.length === 0) {
    return 0;
  }
  const countFor = (perspective as { unread?: boolean }).unread
    ? (id: string) => ThreadCountsStore.unreadCountForCategoryId(id)
    : (id: string) => ThreadCountsStore.totalCountForCategoryId(id);
  let total = 0;
  for (const category of categories) {
    const count = countFor(category.id);
    if (count === null) {
      return 0;
    }
    total += count;
  }
  return total;
}

function currentState(): ThreadListHeaderBarProps {
  const dataSource = ThreadListStore.dataSource();
  const total = totalForCurrentPerspective();
  if (!dataSource) {
    return { selectionState: 'none', total };
  }
  const selected = dataSource.selection.count();
  const loaded = dataSource.itemsCurrentlyInViewMatching(() => true).length;
  const selectionState: SelectAllState =
    selected === 0 ? 'none' : loaded > 0 && selected >= loaded ? 'all' : 'some';
  return { selectionState, total };
}

/**
 * ThreadListStore triggers only when the perspective swaps in a new data source; selection and
 * result changes are emitted by the data source itself, so the bar listens to both, plus the
 * thread counts for the total.
 */
export default class ThreadListHeaderBarContainer extends React.Component<
  Record<string, unknown>,
  ThreadListHeaderBarProps
> {
  static displayName = 'ThreadListHeaderBarContainer';

  state = currentState();

  _unlisteners: (() => void)[] = [];
  _unlistenDataSource?: () => void;

  componentDidMount() {
    this._unlisteners = [
      ThreadListStore.listen(this._onDataSourceReplaced),
      ThreadCountsStore.listen(this._onChange),
    ];
    this._onDataSourceReplaced();
  }

  componentWillUnmount() {
    this._unlisteners.forEach((unlisten) => unlisten());
    this._unlistenDataSource?.();
  }

  _onDataSourceReplaced = () => {
    this._unlistenDataSource?.();
    const dataSource = ThreadListStore.dataSource();
    this._unlistenDataSource = dataSource ? dataSource.listen(this._onChange, this) : undefined;
    this._onChange();
  };

  _onChange = () => {
    this.setState(currentState());
  };

  render() {
    return <ThreadListHeaderBar {...this.state} />;
  }
}

export { ThreadListHeaderBar, SelectAllState };
