import * as Utils from '../../src/flux/models/utils';
import { Message } from '../../src/flux/models/message';
import { SyncbackMetadataTask } from '../../src/flux/tasks/syncback-metadata-task';
import { SyncbackEventTask } from '../../src/flux/tasks/syncback-event-task';

// ActionBridge sends an action's arguments to another window as JSON and rebuilds them there.
const sentToAnotherWindow = <T>(task: T): T =>
  JSON.parse(JSON.stringify([task]), Utils.modelTypesReviver)[0];

describe('undoable tasks sent to another window', () => {
  it('keeps Undo Send undoable', () => {
    const draft = new Message({ id: 'm1', accountId: 'a1', headerMessageId: 'h1' });
    const task = SyncbackMetadataTask.forSaving({
      model: draft,
      pluginId: 'send-later',
      value: { expiration: new Date(), isUndoSend: true },
      undoValue: { expiration: null, isUndoSend: true },
    });

    const received = sentToAnotherWindow(task);

    expect(received instanceof SyncbackMetadataTask).toBe(true);
    expect(received.canBeUndone).toBe(true);
  });

  it('leaves a metadata task without an undo value not undoable', () => {
    const draft = new Message({ id: 'm1', accountId: 'a1' });
    const task = SyncbackMetadataTask.forSaving({ model: draft, pluginId: 'p', value: {} });

    expect(sentToAnotherWindow(task).canBeUndone).toBe(false);
  });

  it('keeps an event change undoable', () => {
    const event = { id: 'e1', ics: 'BEGIN:VCALENDAR', recurrenceStart: 1, recurrenceEnd: 2 } as any;
    const undoData = { ics: 'BEGIN:VCALENDAR', recurrenceStart: 0, recurrenceEnd: 1 };
    const task = SyncbackEventTask.forUpdating({ event, undoData });

    expect(sentToAnotherWindow(task).canBeUndone).toBe(true);
  });
});
