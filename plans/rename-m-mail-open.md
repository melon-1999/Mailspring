# M-Mail: what is still open

Companion to `plans/rename-m-mail.md` (the analysis). This file only lists what is not done.
Section numbers refer to the analysis.

## Done so far

- Step 1: updates come from GitHub Releases of `melon-1999/Mailspring`; crash upload off;
  Sentry reporter removed.
- Step 2: the visible name in texts, window titles and menus (see "Left over from step 2"
  for what it deliberately does not touch).
- Step 3: data folder, bundle id, Mac app name, Message-ID domain (details below).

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
- About window, licence page (`app/static/all_licenses*.html`), README, CONTRIBUTING,
  issue templates.
- Texts that become untrue rather than just renamed, for example "Crash reports have been
  sent to the Mailspring team". They go with step 4.
- Linux packaging metadata (`app/build/resources/linux/*`) and Windows resources: only if
  those platforms are shipped.

## Step 3: data folder, bundle id, keychain (analysis 1c)

Done:
- Data folder is `M-Mail` / `M-Mail-dev` / `M-Mail-spec`. The first start copies the old
  `Mailspring...` folder (without caches) and leaves it in place
  (`app/src/browser/data-folder.js`). Seen working in the dev app: both accounts sync from
  the new folder, saved passwords readable.
- Bundle id is `com.melondevsolutions.mmail` (`appBundleId` in `app/package.json`). The id
  is a choice made here; change it before the first release if another is wanted.
- The Mac app is built as `M-Mail.app` (`MAC_APP_NAME` in `app/build/build.js`), which sets
  the Dock and menu-bar name.
- `Message-ID` of new mail ends in the sender's own domain.

Decided: `productName` in `app/package.json` stays `Mailspring`. Electron names the keychain
entry after it ("Mailspring Safe Storage"), and that entry holds the key for every saved
account password. Renaming it would make all accounts ask for their password again. The
name is only visible in Keychain Access and in the one keychain prompt macOS shows.

Open:
- No packaged build has been made. Not verified: bundle name and id in a real build, and
  that macOS asks once for access to "Mailspring Safe Storage" and then reads the passwords.
- The old data folder is never deleted. Remove `Mailspring-dev` by hand once M-Mail has
  run fine for a while.
- `X-Mailer` / `User-Agent` of sent mail: set by the sync engine, not checked.
- Windows and Linux still build as Mailspring: `Mailspring.exe`, `Mailspring.lnk`,
  `registeredAppUser=Mailspring`, `com.squirrel.mailspring.mailspring`, `.desktop` file.
- `app/build/resources/mac/entitlements.plist` carries upstream's team id and bundle id;
  it only matters once builds are signed.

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
