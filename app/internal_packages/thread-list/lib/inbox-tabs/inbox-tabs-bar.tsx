import React from 'react';
import { RetinaImg } from 'mailspring-component-kit';
import { localized, FocusedPerspectiveStore } from 'mailspring-exports';
import { InboxCategory, INBOX_CATEGORIES } from './inbox-category-rules';
import InboxTabsStore from './inbox-tabs-store';

const TAB_META: Record<InboxCategory, { label: () => string; icon: string }> = {
  primary: { label: () => localized('Primary'), icon: 'inbox.png' },
  promotions: { label: () => localized('Promotions'), icon: 'tag.png' },
  social: { label: () => localized('Social'), icon: 'people.png' },
  updates: { label: () => localized('Updates'), icon: 'important.png' },
};

interface InboxTabsBarProps {
  active: InboxCategory;
  onSelect: (category: InboxCategory) => void;
}

export const InboxTabsBar: React.FC<InboxTabsBarProps> = ({ active, onSelect }) => (
  <div className="inbox-tabs-bar" role="tablist" aria-label={localized('Inbox categories')}>
    {INBOX_CATEGORIES.map((category) => {
      const { label, icon } = TAB_META[category];
      const selected = category === active;
      return (
        <div
          key={category}
          role="tab"
          tabIndex={selected ? 0 : -1}
          aria-selected={selected}
          className={`inbox-tab inbox-tab-${category} ${selected ? 'active' : ''}`}
          onClick={() => onSelect(category)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(category);
            }
          }}
        >
          <RetinaImg name={icon} mode={RetinaImg.Mode.ContentIsMask} />
          <span className="label">{label()}</span>
        </div>
      );
    })}
  </div>
);

/** Shown above the thread list while the inbox is open and the tabs are turned on. */
export default class InboxTabsBarContainer extends React.Component<
  Record<string, unknown>,
  { visible: boolean; active: InboxCategory }
> {
  static displayName = 'InboxTabsBarContainer';

  _unlisteners: (() => void)[] = [];

  state = this._currentState();

  componentDidMount() {
    this._unlisteners = [
      InboxTabsStore.listen(this._onChange),
      FocusedPerspectiveStore.listen(this._onChange),
    ];
  }

  componentWillUnmount() {
    this._unlisteners.forEach((unlisten) => unlisten());
  }

  _currentState() {
    return { visible: InboxTabsStore.isShowingTabs(), active: InboxTabsStore.active() };
  }

  _onChange = () => {
    this.setState(this._currentState());
  };

  render() {
    if (!this.state.visible) {
      return null;
    }
    return (
      <InboxTabsBar
        active={this.state.active}
        onSelect={(category) => InboxTabsStore.setActive(category)}
      />
    );
  }
}
