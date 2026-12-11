# M-Mail

M-Mail is an email client for macOS. It is a modified version of
[Mailspring](https://github.com/Foundry376/Mailspring) by Foundry 376, LLC, and is not
made or endorsed by Foundry 376.

What is different from Mailspring:

- No Mailspring ID, no subscription and no cloud features. Nothing is sent to the
  Mailspring website; crash reports stay on your computer.
- An interface modelled on Gmail.
- Help is built into the app (Help > M-Mail Help).
- Updates come from this repository's
  [releases](https://github.com/melon-1999/Mailspring/releases).

The interface is written in TypeScript with [Electron](https://www.electronjs.org/) and
[React](https://react.dev/). Mail is synced by Mailspring's sync engine
([Mailspring-Sync](https://github.com/Foundry376/Mailspring-Sync), C++), which runs on
your computer; `npm install` downloads the build that Mailspring publishes.

## Install

Download `M-Mail.zip` from the
[releases page](https://github.com/melon-1999/Mailspring/releases), unpack it and move
`M-Mail.app` to Applications. The builds are not signed with an Apple Developer ID, so the
first start needs System Settings > Privacy & Security > "Open Anyway".

## Run from source

```
npm install
npm start
```

`npm start` runs with `--dev` and keeps its data in
`~/Library/Application Support/M-Mail-dev`, apart from an installed M-Mail.

```
npm test          # all specs
npm run lint      # eslint with prettier
npm run typecheck
npm run build     # app/dist/M-Mail.zip
```

[CONTRIBUTING.md](CONTRIBUTING.md) has more on the development setup, and
[CLAUDE.md](CLAUDE.md) describes the architecture.

## Licence

GPLv3, see [LICENSE.md](LICENSE.md). Mailspring is Copyright Foundry 376, LLC; the
changes for M-Mail are Copyright MelonDevSolutions.
