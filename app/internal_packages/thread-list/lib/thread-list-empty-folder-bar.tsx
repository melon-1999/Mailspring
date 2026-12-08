import React from 'react';
import { ListensToFluxStore, LoadingSpinner } from 'mailspring-component-kit';
import {
  localized,
  Actions,
  Folder,
  TaskQueue,
  ExpungeAllInFolderTask,
  FocusedPerspectiveStore,
  ThreadCountsStore,
} from 'mailspring-exports';

interface ThreadListEmptyFolderBarProps {
  role: string;
  folders: Folder[];
  count: number;
  busy: boolean;
}

function folderNotice(role: string, count: number) {
  const n = count.toLocaleString();
  if (role === 'trash') {
    return count > 1 ? localized('%@ threads in the trash', n) : localized('1 thread in the trash');
  }
  return count > 1 ? localized('%@ threads in spam', n) : localized('1 thread in spam');
}

class ThreadListEmptyFolderBar extends React.Component<ThreadListEmptyFolderBarProps> {
  static displayName = 'ThreadListEmptyFolderBar';

  _onClick = () => {
    const { folders } = this.props;

    Actions.queueTasks(
      folders.map(
        (folder) =>
          new ExpungeAllInFolderTask({
            accountId: folder.accountId,
            folder,
          })
      )
    );
  };

  render() {
    const { role, count, busy } = this.props;
    if (!role || count === 0) {
      return false;
    }
    return (
      <div className="thread-list-empty-folder-bar">
        <div className="notice">{folderNotice(role, count)}</div>
        {busy ? (
          <div className="btn">
            <LoadingSpinner size={16} />
          </div>
        ) : (
          <div className="btn" onClick={this._onClick}>
            {role === 'trash' ? localized('Empty Trash now') : localized('Empty Spam now')}
          </div>
        )}
      </div>
    );
  }
}

export default ListensToFluxStore(ThreadListEmptyFolderBar, {
  stores: [TaskQueue, ThreadCountsStore, FocusedPerspectiveStore],
  getStateFromStores: (props) => {
    const p = FocusedPerspectiveStore.current();
    const folders = (p && p.categories()) || [];

    if (
      !folders.length ||
      !folders.every((c) => c instanceof Folder && (c.role === 'trash' || c.role === 'spam'))
    ) {
      return { role: null, folders: null };
    }

    return {
      folders,
      role: folders[0].role,
      busy: TaskQueue.findTasks(ExpungeAllInFolderTask).some((t) =>
        folders.map((f) => f.accountId).includes(t.accountId)
      ),
      count: folders.reduce(
        (sum, { id }) => sum + ThreadCountsStore.totalCountForCategoryId(id),
        0
      ),
    };
  },
});
