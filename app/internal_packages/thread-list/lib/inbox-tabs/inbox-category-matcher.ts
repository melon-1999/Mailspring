import { Matcher, Model } from 'mailspring-exports';
import { InboxCategory, whereSQLForCategory } from './inbox-category-rules';

/**
 * Narrows a thread query to one inbox category. The category depends on the thread's messages,
 * which a changed Thread model does not carry, so every model counts as matching and a thread
 * the results lack makes the subscription run the query again (as StructuredSearchMatcher does).
 */
export class InboxCategoryMatcher extends Matcher {
  category: InboxCategory;

  constructor(category: InboxCategory) {
    super(null, null, null);
    this.category = category;
  }

  attribute() {
    return null;
  }

  value() {
    return null;
  }

  evaluate() {
    return true;
  }

  joinSQL() {
    return false as const;
  }

  whereSQL(klass: typeof Model) {
    return whereSQLForCategory(this.category, klass.name);
  }
}
