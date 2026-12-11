# Contributing

This repository is a modified version of [Mailspring](https://github.com/Foundry376/Mailspring).
A change that would help every Mailspring user is best proposed there; this repository
takes what is specific to this version.

## Issues and pull requests

Report bugs and suggest features in this repository's
[issues](https://github.com/melon-1999/Mailspring/issues). Say which version you run
(Mailspring > About Mailspring) and how to reproduce the problem.

Pull requests are welcome. Run `npm run lint`, `npm run typecheck` and `npm test` first.

# Build and run from source

## Prerequisites

git and Node.js v20 LTS, plus on macOS Python and Xcode's Command Line Tools
(`xcode-select --install`). This version is built and tested on macOS only; the Windows and
Linux parts of the code are Mailspring's and are not maintained here.

```
git clone https://github.com/melon-1999/Mailspring
cd Mailspring
npm install
npm start
```

### The Mailsync binary

The sync engine ([Mailspring-Sync](https://github.com/Foundry376/Mailspring-Sync)) is a
separate C++ program that the app spawns per account. You don't need to build it: the
`postinstall` step of `npm install` downloads the prebuilt `mailsync` binary that
Mailspring publishes for the `mailsync` submodule's pinned commit and unpacks it into
`./app`. If you've checked out the submodule (`git submodule update --init`) to work on
the sync engine, postinstall skips the download and expects you to build it yourself;
remove the submodule checkout and re-run `npm run postinstall` to go back to the prebuilt
binary.

## Development workflow

### App data

`npm start` runs with the `--dev` flag and keeps its data in
`~/Library/Application Support/Mailspring-dev`, apart from an installed copy.

### Developer tools

Open them from Developer > Toggle Developer Tools.

- Errors and warnings show in the console.
- On the console, `$m` is a shorthand for `mailspring-exports` and gives access to the
  global stores and model classes.
- Developer > Reload (`Cmd+Option+L`) reruns the window's code after a change. Code in
  `app/src/browser` runs in the main process and needs a full restart.

### Linting and tests

`npm run lint` runs `eslint` with `prettier`, `npm run typecheck` runs the TypeScript
compiler, and `npm test` runs all specs; `npm test -- --spec-file-pattern='calendar'` runs
only the spec files whose path matches.

### Testing a language

Pass a language code to Electron: `npm start -- --lang=de`.

### Further reading

[CLAUDE.md](CLAUDE.md) describes the architecture, and
[PLUGIN_SYSTEM_ARCHITECTURE.md](PLUGIN_SYSTEM_ARCHITECTURE.md) the plugin system.

# Code of Conduct

Be considerate and keep discussion on the topic of the issue. This project follows the
[Contributor Code of Conduct](CODE_OF_CONDUCT.md).
