import {
  isUnsubscribed,
  markUnsubscribed,
  onUnsubscribedChange,
  UNSUBSCRIBED_SENDERS_STORAGE_KEY,
} from '../lib/unsubscribed-senders';

describe('unsubscribed senders', function () {
  beforeEach(function () {
    window.localStorage.removeItem(UNSUBSCRIBED_SENDERS_STORAGE_KEY);
  });
  afterEach(function () {
    window.localStorage.removeItem(UNSUBSCRIBED_SENDERS_STORAGE_KEY);
  });

  it('remembers a sender regardless of case and spacing', function () {
    expect(isUnsubscribed('news@hbomax.com')).toBe(false);
    markUnsubscribed(' News@HBOmax.com ');
    expect(isUnsubscribed('news@hbomax.com')).toBe(true);
    expect(isUnsubscribed('other@hbomax.com')).toBe(false);
  });

  it('ignores an empty address', function () {
    markUnsubscribed('');
    expect(isUnsubscribed('')).toBe(false);
  });

  it('tells listeners in this window', function () {
    const listener = jasmine.createSpy('listener');
    const dispose = onUnsubscribedChange(listener);
    markUnsubscribed('news@hbomax.com');
    dispose();
    markUnsubscribed('deals@shop.com');
    expect(listener.callCount).toBe(1);
  });

  it('survives unreadable stored data', function () {
    window.localStorage.setItem(UNSUBSCRIBED_SENDERS_STORAGE_KEY, '{not json');
    expect(isUnsubscribed('news@hbomax.com')).toBe(false);
  });
});
