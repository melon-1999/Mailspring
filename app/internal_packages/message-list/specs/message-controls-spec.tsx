import React from 'react';
import ReactDOM from 'react-dom';
import {
  Actions,
  Contact,
  Message,
  Thread,
  CategoryStore,
  ChangeFolderTask,
  ChangeUnreadTask,
  ChangeLabelsTask,
  Folder,
  Label,
  localized,
} from 'mailspring-exports';
import MessageControls from '../lib/message-controls';

const sender = new Contact({ name: 'HBO Max', email: 'no-reply@info.hbomax.com' });
const message = new Message({
  id: 'm1',
  accountId: TEST_ACCOUNT_ID,
  from: [sender],
  to: [new Contact({ email: TEST_ACCOUNT_EMAIL })],
  cc: [],
  bcc: [],
});
const thread = new Thread({ id: 't1', accountId: TEST_ACCOUNT_ID });

const render = () => {
  const container = document.createElement('div');
  return ReactDOM.render(
    <MessageControls thread={thread} message={message} />,
    container
  ) as unknown as MessageControls;
};

const entry = (controls: MessageControls, name: string) =>
  controls._menuEntries().find((e) => 'name' in e && e.name === name) as {
    select: () => void;
  };

describe('MessageControls', function () {
  it("groups Gmail's message actions in the more menu", function () {
    spyOn(AppEnv, 'inDevMode').andReturn(false);
    const names = render()
      ._menuEntries()
      .map((e) => ('divider' in e ? '—' : e.name));
    expect(names).toEqual([
      localized('Forward'),
      '—',
      localized('Delete'),
      localized('Mark as Unread'),
      '—',
      localized('Mark as Spam'),
      '—',
      localized('Filter messages like these'),
      localized('Print Thread'),
      localized('Download as .eml'),
      localized('Show Original'),
    ]);
  });

  it('moves only this message to the trash', function () {
    const trash = new Folder({ id: 'trash', accountId: TEST_ACCOUNT_ID, role: 'trash' });
    spyOn(CategoryStore, 'getTrashCategory').andReturn(trash);
    spyOn(Actions, 'queueTask');
    entry(render(), localized('Delete')).select();
    const task = (Actions.queueTask as unknown as jasmine.Spy).calls[0].args[0];
    expect(task instanceof ChangeFolderTask).toBe(true);
    expect(task.messageIds).toEqual(['m1']);
    expect(task.threadIds).toEqual([]);
  });

  it('marks the conversation important when the account has the label', function () {
    const important = new Label({ id: 'imp', accountId: TEST_ACCOUNT_ID, role: 'important' });
    spyOn(CategoryStore, 'getCategoryByRole').andCallFake((acc, role) =>
      role === 'important' ? important : null
    );
    spyOn(Actions, 'queueTask');
    entry(render(), localized('Mark as Important')).select();
    const task = (Actions.queueTask as unknown as jasmine.Spy).calls[0].args[0];
    expect(task instanceof ChangeLabelsTask).toBe(true);
    expect(task.labelsToAdd.map((l) => l.id)).toEqual(['imp']);
    expect(task.threadIds).toEqual(['t1']);
  });

  it('marks only this message unread', function () {
    spyOn(Actions, 'queueTask');
    entry(render(), localized('Mark as Unread')).select();
    const task = (Actions.queueTask as unknown as jasmine.Spy).calls[0].args[0];
    expect(task instanceof ChangeUnreadTask).toBe(true);
    expect(task.unread).toBe(true);
    expect(task.messageIds).toEqual(['m1']);
  });

  it('opens a new mail rule for the sender', function () {
    spyOn(Actions, 'addMailRule');
    spyOn(Actions, 'switchPreferencesTab');
    spyOn(Actions, 'openPreferences');
    entry(render(), localized('Filter messages like these')).select();
    const rule = (Actions.addMailRule as unknown as jasmine.Spy).calls[0].args[0];
    expect(rule.name).toBe('HBO Max');
    expect(rule.conditions[0].templateKey).toBe('from');
    expect(rule.conditions[0].value).toBe('no-reply@info.hbomax.com');
    expect(Actions.switchPreferencesTab).toHaveBeenCalledWith('Mail Rules', { itemId: rule.id });
    expect(Actions.openPreferences).toHaveBeenCalled();
  });
});
