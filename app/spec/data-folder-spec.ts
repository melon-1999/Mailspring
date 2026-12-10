import fs from 'fs';
import os from 'os';
import path from 'path';

const { folderNamesFor, adoptPreviousDataFolder } = require('../src/browser/data-folder');

describe('data folder', () => {
  let appData: string;
  const names = folderNamesFor({ devMode: false, specMode: false });

  beforeEach(() => {
    appData = fs.mkdtempSync(path.join(os.tmpdir(), 'data-folder-spec-'));
  });

  afterEach(() => {
    fs.rmSync(appData, { recursive: true, force: true });
  });

  it('has its own name in each mode', () => {
    expect(folderNamesFor({}).current).toEqual('M-Mail');
    expect(folderNamesFor({ devMode: true }).current).toEqual('M-Mail-dev');
    expect(folderNamesFor({ devMode: true, specMode: true }).current).toEqual('M-Mail-spec');
  });

  it('copies the previous folder on the first start and leaves it in place', () => {
    const previous = path.join(appData, names.previous);
    fs.mkdirSync(path.join(previous, 'files', 'ab'), { recursive: true });
    fs.writeFileSync(path.join(previous, 'config.json'), '{"a":1}');
    fs.writeFileSync(path.join(previous, 'files', 'ab', 'x.txt'), 'x');

    expect(adoptPreviousDataFolder(appData, names)).toBe(true);

    const current = path.join(appData, names.current);
    expect(fs.readFileSync(path.join(current, 'config.json'), 'utf8')).toEqual('{"a":1}');
    expect(fs.readFileSync(path.join(current, 'files', 'ab', 'x.txt'), 'utf8')).toEqual('x');
    expect(fs.existsSync(path.join(previous, 'config.json'))).toBe(true);
  });

  it('leaves caches and locks behind', () => {
    const previous = path.join(appData, names.previous);
    fs.mkdirSync(path.join(previous, 'Cache'), { recursive: true });
    fs.mkdirSync(path.join(previous, 'compile-cache'));
    fs.writeFileSync(path.join(previous, 'SingletonLock'), '');
    fs.writeFileSync(path.join(previous, 'edgehill.db'), 'db');

    adoptPreviousDataFolder(appData, names);

    expect(fs.readdirSync(path.join(appData, names.current))).toEqual(['edgehill.db']);
  });

  it('does not touch a folder that already exists', () => {
    fs.mkdirSync(path.join(appData, names.previous));
    fs.writeFileSync(path.join(appData, names.previous, 'config.json'), 'old');
    fs.mkdirSync(path.join(appData, names.current));

    expect(adoptPreviousDataFolder(appData, names)).toBe(false);
    expect(fs.readdirSync(path.join(appData, names.current))).toEqual([]);
  });

  it('does nothing without a previous folder', () => {
    expect(adoptPreviousDataFolder(appData, names)).toBe(false);
    expect(fs.existsSync(path.join(appData, names.current))).toBe(false);
  });

  it('replaces a copy that was interrupted', () => {
    fs.mkdirSync(path.join(appData, names.previous));
    fs.writeFileSync(path.join(appData, names.previous, 'config.json'), 'whole');
    fs.mkdirSync(path.join(appData, `${names.current}.copying`));
    fs.writeFileSync(path.join(appData, `${names.current}.copying`, 'half'), '');

    adoptPreviousDataFolder(appData, names);

    expect(fs.readdirSync(path.join(appData, names.current))).toEqual(['config.json']);
  });
});
