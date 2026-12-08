import React from 'react';
import ReactDOM from 'react-dom';
import ReactTestUtils from 'react-dom/test-utils';
import { Thread } from 'mailspring-exports';
import { categoryForMessages, whereSQLForCategory } from '../lib/inbox-tabs/inbox-category-rules';
import { InboxCategoryMatcher } from '../lib/inbox-tabs/inbox-category-matcher';
import { InboxTabsBar } from '../lib/inbox-tabs/inbox-tabs-bar';

describe('Inbox category rules', function () {
  it('puts mail from a social network under Social, even with an unsubscribe header', function () {
    expect(
      categoryForMessages([
        { fromEmail: 'messages-noreply@linkedin.com', listUnsubscribe: '<https://x/u>' },
      ])
    ).toBe('social');
    expect(categoryForMessages([{ fromEmail: 'notify@mail.Facebookmail.com' }])).toBe('social');
  });

  it('does not treat a lookalike domain as social', function () {
    expect(categoryForMessages([{ fromEmail: 'hello@notlinkedin.com' }])).toBe('primary');
  });

  it('puts bulk mail with List-Unsubscribe under Promotions', function () {
    expect(
      categoryForMessages([
        { fromEmail: 'no-reply@shop.com', listUnsubscribe: '<mailto:u@shop.com>' },
      ])
    ).toBe('promotions');
  });

  it('puts marketing addresses under Promotions when the header was not stored', function () {
    expect(categoryForMessages([{ fromEmail: 'info@sales.alibaba.com' }])).toBe('promotions');
    expect(categoryForMessages([{ fromEmail: 'newsletter@mobbin.com' }])).toBe('promotions');
    expect(categoryForMessages([{ fromEmail: 'anna@sales.com' }])).toBe('primary');
  });

  it('puts automated senders without List-Unsubscribe under Updates', function () {
    expect(categoryForMessages([{ fromEmail: 'no-reply@accounts.google.com' }])).toBe('updates');
    expect(categoryForMessages([{ fromEmail: 'receipts-de@store.com' }])).toBe('updates');
    expect(categoryForMessages([{ fromEmail: 'no_reply@email.apple.com' }])).toBe('updates');
    expect(categoryForMessages([{ fromEmail: 'googleone-noreply@google.com' }])).toBe('updates');
  });

  it('keeps personal mail under Primary', function () {
    expect(categoryForMessages([{ fromEmail: 'lilian@example.com' }])).toBe('primary');
    expect(categoryForMessages([{ fromEmail: 'noreplyfan@example.com' }])).toBe('primary');
  });

  it('escapes the underscore in no_reply so LIKE does not treat it as a wildcard', function () {
    expect(whereSQLForCategory('updates')).toContain("LIKE 'no\\_reply@%' ESCAPE '\\'");
  });

  it('builds mutually exclusive SQL against the given thread table', function () {
    const primary = whereSQLForCategory('primary', 'Thread');
    expect(primary).toContain('`M`.`threadId` = `Thread`.`id`');
    expect(primary.startsWith('(NOT ')).toBe(true);
    expect(whereSQLForCategory('updates')).toContain('AND NOT');
  });
});

describe('InboxCategoryMatcher', function () {
  it('keeps every thread as a candidate so the query decides', function () {
    const matcher = new InboxCategoryMatcher('promotions');
    expect(matcher.evaluate()).toBe(true);
    expect(matcher.joinSQL()).toBe(false);
    expect(matcher.whereSQL(Thread)).toContain('hListUnsub');
  });
});

describe('InboxTabsBar', function () {
  it('marks the open tab and reports clicks on the others', function () {
    const onSelect = jasmine.createSpy('onSelect');
    const container = document.createElement('div');
    ReactDOM.render(<InboxTabsBar active="primary" onSelect={onSelect} />, container);

    const tabs = container.querySelectorAll('[role=tab]');
    expect(tabs.length).toBe(4);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    ReactTestUtils.Simulate.click(container.querySelector('.inbox-tab-social'));
    expect(onSelect).toHaveBeenCalledWith('social');
  });
});
