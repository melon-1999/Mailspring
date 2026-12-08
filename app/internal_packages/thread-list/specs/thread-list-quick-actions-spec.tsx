import React from 'react';
import ReactDOM from 'react-dom';
import ReactTestUtils from 'react-dom/test-utils';
import { Thread, Actions, TaskFactory } from 'mailspring-exports';
import { ThreadUnreadQuickAction } from '../lib/thread-list-quick-actions';

const threadWith = (unread: boolean) =>
  new Thread({}).fromJSON({
    id: `thread_${unread ? 'unread' : 'read'}`,
    account_id: TEST_ACCOUNT_ID,
    subject: 'Subject',
    unread,
  });

const renderAction = (thread: Thread) => {
  const container = document.createElement('div');
  ReactDOM.render(<ThreadUnreadQuickAction thread={thread} />, container);
  return container.querySelector('.action') as HTMLElement;
};

describe('ThreadUnreadQuickAction', function () {
  beforeEach(function () {
    spyOn(Actions, 'queueTask');
    spyOn(TaskFactory, 'taskForSettingUnread').andCallThrough();
  });

  it('marks a read thread as unread', function () {
    const action = renderAction(threadWith(false));
    expect(action.classList.contains('action-mark-unread')).toBe(true);

    ReactTestUtils.Simulate.click(action);

    const args = (TaskFactory.taskForSettingUnread as any).mostRecentCall.args[0];
    expect(args.unread).toBe(true);
    expect(args.threads.map((t) => t.id)).toEqual(['thread_read']);
    expect(Actions.queueTask).toHaveBeenCalled();
  });

  it('marks an unread thread as read', function () {
    const action = renderAction(threadWith(true));
    expect(action.classList.contains('action-mark-read')).toBe(true);

    ReactTestUtils.Simulate.click(action);

    expect((TaskFactory.taskForSettingUnread as any).mostRecentCall.args[0].unread).toBe(false);
  });
});
