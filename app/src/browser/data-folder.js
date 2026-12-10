/* eslint global-require: 0 */
const fs = require('fs');
const path = require('path');

// The data folder was named after upstream ("Mailspring") before this app had its own name.
const FOLDER_NAMES = {
  normal: { current: 'M-Mail', previous: 'Mailspring' },
  dev: { current: 'M-Mail-dev', previous: 'Mailspring-dev' },
  spec: { current: 'M-Mail-spec', previous: 'Mailspring-spec' },
};

// Chromium rebuilds these, and a lock copied from a running app would block the start.
const NOT_COPIED =
  /^(Cache|Code Cache|GPUCache|GPUPersistentCache|DawnGraphiteCache|DawnWebGPUCache|GraphiteDawnCache|compile-cache|blob_storage|Singleton.*)$/;

function folderNamesFor({ devMode, specMode }) {
  if (specMode) return FOLDER_NAMES.spec;
  if (devMode) return FOLDER_NAMES.dev;
  return FOLDER_NAMES.normal;
}

// Brings accounts, settings and the mail cache along the first time the app starts under its
// own folder name. The old folder is copied, not moved, so an upstream install on the same
// machine keeps working. The copy lands under a temporary name first: a start that finds the
// new folder must be able to trust that it is complete.
function adoptPreviousDataFolder(appDataPath, names) {
  const current = path.join(appDataPath, names.current);
  const previous = path.join(appDataPath, names.previous);
  if (fs.existsSync(current) || !fs.existsSync(previous)) {
    return false;
  }
  const partial = `${current}.copying`;
  fs.rmSync(partial, { recursive: true, force: true });
  fs.cpSync(previous, partial, {
    recursive: true,
    filter: (source) => source === previous || !NOT_COPIED.test(path.basename(source)),
  });
  fs.renameSync(partial, current);
  return true;
}

module.exports = { folderNamesFor, adoptPreviousDataFolder };
