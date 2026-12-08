import MailspringStore from 'mailspring-store';
import { FocusedPerspectiveStore, Matcher } from 'mailspring-exports';
import { InboxCategory } from './inbox-category-rules';
import { InboxCategoryMatcher } from './inbox-category-matcher';

export const INBOX_TABS_CONFIG_KEY = 'core.reading.inboxCategoryTabs';

/**
 * Holds which inbox category tab is open. The tab applies only while the inbox is shown and
 * starts on Primary each launch, as in Gmail.
 */
class InboxTabsStore extends MailspringStore {
  _active: InboxCategory = 'primary';
  _enabled = AppEnv.config.get(INBOX_TABS_CONFIG_KEY) !== false;

  constructor() {
    super();
    AppEnv.config.onDidChange(INBOX_TABS_CONFIG_KEY, ({ newValue }) => {
      this._enabled = newValue !== false;
      this.trigger();
    });
  }

  enabled() {
    return this._enabled;
  }

  active() {
    return this._active;
  }

  isShowingTabs() {
    const perspective = FocusedPerspectiveStore.current();
    return this._enabled && !!perspective && perspective.isInbox();
  }

  setActive(category: InboxCategory) {
    if (category === this._active) {
      return;
    }
    this._active = category;
    this.trigger();
  }

  /** The matchers the thread list adds to the inbox query, or none outside the inbox. */
  matchersForCurrentPerspective(): Matcher[] {
    return this.isShowingTabs() ? [new InboxCategoryMatcher(this._active)] : [];
  }
}

export default new InboxTabsStore();
