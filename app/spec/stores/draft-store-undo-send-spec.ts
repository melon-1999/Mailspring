import {
  Actions,
  Message,
  Thread,
  DraftStore,
  DatabaseStore,
  TaskQueue,
  FocusedContentStore,
  SyncbackMetadataTask,
} from 'mailspring-exports';

const flushPromises = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

describe('DraftStore after Undo Send', () => {
  let draft: Message;

  const undoSendTask = () =>
    SyncbackMetadataTask.forSaving({
      model: draft,
      pluginId: 'send-later',
      value: { expiration: new Date(Date.now() + 5000), isUndoSend: true, actionKey: 'send' },
      undoValue: { expiration: null, isUndoSend: true },
    }).createUndoTask();

  beforeEach(() => {
    draft = new Message({
      id: 'draft-id',
      headerMessageId: 'undone-draft',
      threadId: 'thread-1',
      draft: true,
    });
    spyOn(TaskQueue, 'waitForPerformLocal').andCallFake((task) => Promise.resolve(task));
    spyOn(DatabaseStore, 'find').andCallFake(() => Promise.resolve(draft) as any);
    spyOn(Actions, 'composePopoutDraft');
  });

  it('opens the draft in a composer window', async () => {
    spyOn(FocusedContentStore, 'focused').andReturn(null);
    DraftStore._onTasksQueued([undoSendTask()]);
    await flushPromises();
    expect(Actions.composePopoutDraft).toHaveBeenCalledWith('undone-draft');
  });

  it('leaves the draft to the inline composer when its thread is open', async () => {
    spyOn(FocusedContentStore, 'focused').andReturn(new Thread({ id: 'thread-1' }));
    DraftStore._onTasksQueued([undoSendTask()]);
    await flushPromises();
    expect(Actions.composePopoutDraft).not.toHaveBeenCalled();
  });

  it('does nothing when the message has already been sent', async () => {
    spyOn(FocusedContentStore, 'focused').andReturn(null);
    draft.draft = false;
    DraftStore._onTasksQueued([undoSendTask()]);
    await flushPromises();
    expect(Actions.composePopoutDraft).not.toHaveBeenCalled();
  });

  it('ignores other metadata changes, including the send itself', async () => {
    spyOn(FocusedContentStore, 'focused').andReturn(null);
    const send = undoSendTask().createUndoTask();
    const other = SyncbackMetadataTask.forSaving({
      model: draft,
      pluginId: 'open-tracking',
      value: { open_count: 0 },
    });
    DraftStore._onTasksQueued([send, other]);
    await flushPromises();
    expect(Actions.composePopoutDraft).not.toHaveBeenCalled();
  });
});
