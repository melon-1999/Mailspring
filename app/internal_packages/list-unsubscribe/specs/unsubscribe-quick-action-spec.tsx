import React from 'react';
import ReactDOM from 'react-dom';
import ReactTestUtils from 'react-dom/test-utils';
import { Thread, Message, Contact } from 'mailspring-exports';
import { UnsubscribeQuickAction } from '../lib/unsubscribe-quick-action';
import { markUnsubscribed, UNSUBSCRIBED_SENDERS_STORAGE_KEY } from '../lib/unsubscribed-senders';

const { shell } = require('electron');

const threadWithMessages = (messages: Partial<Message>[]) => {
  const thread = new Thread({}).fromJSON({
    id: 'thread_1',
    account_id: TEST_ACCOUNT_ID,
    subject: 'Newsletter',
  }) as Thread & { __messages?: Message[] };
  thread.__messages = messages.map((m) => Object.assign(new Message({}), m));
  return thread;
};

const renderChip = (thread: Thread) => {
  const container = document.createElement('div');
  ReactDOM.render(<UnsubscribeQuickAction thread={thread} />, container);
  return container.querySelector('.action-unsubscribe-chip') as HTMLElement;
};

describe('UnsubscribeQuickAction', function () {
  it('renders nothing without a List-Unsubscribe header', function () {
    expect(renderChip(threadWithMessages([{ id: 'm1' }]))).toBe(null);
  });

  it('ignores drafts that carry the header', function () {
    const thread = threadWithMessages([
      { id: 'm1', draft: true, listUnsubscribe: '<https://example.com/u>' },
    ]);
    expect(renderChip(thread)).toBe(null);
  });

  it('opens a web unsubscribe link without asking', function () {
    spyOn(shell, 'openExternal');
    const chip = renderChip(
      threadWithMessages([{ id: 'm1', listUnsubscribe: '<https://example.com/u>' }])
    );
    expect(chip).not.toBe(null);

    ReactTestUtils.Simulate.click(chip);

    expect(shell.openExternal).toHaveBeenCalledWith('https://example.com/u');
  });

  it('shows a sender remembered as unsubscribed', function () {
    markUnsubscribed('news@hbomax.com');
    const chip = renderChip(
      threadWithMessages([
        {
          id: 'm1',
          listUnsubscribe: '<https://example.com/u>',
          from: [new Contact({ name: 'HBO', email: 'news@hbomax.com' })],
        },
      ])
    );
    window.localStorage.removeItem(UNSUBSCRIBED_SENDERS_STORAGE_KEY);

    expect(chip.className).toContain('unsubscribe-chip-success');
  });
});
