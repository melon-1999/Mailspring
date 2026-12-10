# M-Mail: what is still open

Companion to `plans/rename-m-mail.md` (the analysis). This file only lists what is not done.
Section numbers refer to the analysis.

## Done so far

- Step 1: updates come from GitHub Releases of `melon-1999/Mailspring`; crash upload off;
  Sentry reporter removed.
- Step 2: the visible name in texts, window titles and menus (see "Left over from step 2"
  for what it deliberately does not touch).

## Left over from step 1 (updates)

- No release exists yet, so no update can ever be offered. First release needs a tag in the
  form `2.0.1-m.1`.
- CI still uploads builds to upstream's S3 bucket with secrets this repo does not have
  (`.github/workflows/build-*.yaml`). Replace with "create GitHub release, attach
  installer".
- `app/src/browser/autoupdate-impl-win32.ts` is no longer used. Delete it, or keep it for
  signed Windows builds later.
- The "Check for Updates" dialog was not seen in the running app; the updater was only run
  against GitHub outside the app.
- Silent in-place updates need an Apple Developer ID (analysis section 3, option B).

## Left over from step 2 (visible name)

- Icon: app icon, tray icons, DMG background, Windows and Linux icons are still Mailspring
  artwork. Needs an M-Mail icon first.
- `productName` in `app/package.json`, `app.setName`, the `.app` bundle name and the Dock
  and menu-bar name of a packaged build still say Mailspring. On macOS the keychain entry
  for saved passwords is named after the app name, so this moves to step 3.
- About window, licence page (`app/static/all_licenses*.html`), README, CONTRIBUTING,
  issue templates.
- Texts that become untrue rather than just renamed, for example "Crash reports have been
  sent to the Mailspring team". They go with step 4.
- Linux packaging metadata (`app/build/resources/linux/*`) and Windows resources: only if
  those platforms are shipped.

## Step 3: data folder, bundle id, keychain (analysis 1c)

- Data folder `Mailspring` / `Mailspring-dev` / `Mailspring-spec` to `M-Mail...`, with a
  one-time copy of the old folder.
- Bundle id `com.mailspring.mailspring` to an own one.
- `productName` and app name to `M-Mail`. Test first whether saved account passwords stay
  readable; if not, they must be typed once more.
- `Message-ID` domain `@getmailspring.com` in sent mail (`draft-factory.ts:69`): use the
  sender's domain.
- `X-Mailer` / `User-Agent` of sent mail: set by the sync engine, not checked.
- Windows-only names: `Mailspring.lnk`, `registeredAppUser=Mailspring`, registry files.

## Step 4: website calls (analysis section 2)

Automatic calls still in the app:
- `id.getmailspring.com` through `mailspring-api-request.ts`: identity refresh,
  feature-usage events, and `IDENTITY_SERVER` handed to the sync engine.
- `logo.getmailspring.com` company logo in the signature editor.
- `www.getmailspring.com/signature-assets/*.gif` social icons in signature templates.

Links and features:
- Help menu, docs links in dialogs, onboarding help links, forum button on account errors,
  `support@getmailspring.com` in two error texts (analysis 2b, one proposal per place).
- Mailspring ID and Pro block: preferences tab, upgrade modal, ID sign-in and newsletter in
  onboarding, link and open tracking, thread sharing, activity share button, Views sharing
  and authoring proxy (analysis 2c).

## Later, optional

- Own build of the sync engine (fork of `Foundry376/Mailspring-Sync`): removes the download
  from `mailspring-builds.s3.amazonaws.com` at `npm install` and gives control over
  `X-Mailer`.
- Apple Developer ID, signing and notarisation.

## Questions waiting for an answer

- Is there an Apple Developer ID?
- Platforms: macOS only, or also Windows and Linux?
- Link and open tracking: remove, or keep until an own server exists?
- Icon for M-Mail.
- "M-Mail" has not been checked for existing products or trademarks.
