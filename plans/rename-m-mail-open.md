# M-Mail: what is still open

Companion to `plans/rename-m-mail.md` (the analysis). This file only lists what is not done.
Section numbers refer to the analysis.

## Done so far

- Step 1: updates come from GitHub Releases of `melon-1999/Mailspring`; crash upload off;
  Sentry reporter removed.
- Step 2: the visible name in texts, window titles and menus (see "Left over from step 2"
  for what it deliberately does not touch).
- Step 3: data folder, bundle id, Mac app name, Message-ID domain (details below).
- Step 4: links to the Mailspring website and the ways into a Mailspring ID (details below).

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

`productName` in `app/package.json` stays `Mailspring` for now; see "To look at again:
productName" below.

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

## To look at again: productName

State: `"productName": "Mailspring"` in `app/package.json` was left unchanged on purpose.

Why: Electron takes the app's runtime name from it, and names the macOS keychain entry
after that name: service "Mailspring Safe Storage", account "Mailspring Key" (checked on
this Mac, the entry exists and is the one the dev app uses). The key in that entry encrypts
the `credentials` blob in `config.json`, which holds every account's password and OAuth
token. With another name Electron looks for "M-Mail Safe Storage", finds nothing, cannot
decrypt the blob, and the app stops with "could not read your saved passwords and cannot
continue" (`app/src/key-manager.ts`).

What still shows the old name because of this:
- Keychain Access lists "Mailspring Safe Storage".
- A packaged M-Mail asks once: "M-Mail wants to use ... Mailspring Safe Storage".
- M-Mail and an upstream Mailspring on the same Mac share that entry. Harmless, but each
  can decrypt the other's saved passwords.
- Anything Electron derives from the runtime name on Windows and Linux (dialog titles,
  tray id). Not looked at; only macOS is in use.

Options when we come back to it:
1. Leave it. Nothing to do, no user ever re-enters a password.
2. Rename and re-enter. Set `productName` to `M-Mail`; every account must be signed in
   again once (Gmail accounts through Google's sign-in). The mail cache stays. Before that,
   key-manager's hard stop needs a "sign in again" path instead of "cannot continue".
3. Rename and carry the key over. Copy the secret of "Mailspring Safe Storage" into a new
   entry "M-Mail Safe Storage" / "M-Mail Key"; the existing blob then decrypts unchanged.
   Needs a one-time step that reads a keychain secret (macOS asks for the login password),
   either a command the user runs or a migration inside the app. Not tried.

Also tied to the same name, to decide together: `app.setName('Mailspring')` on Linux
(`main.js`), the crash reporter's `productName` (`error-logger.js`), and the Windows names
listed under step 3.

## Choices made along the way, to confirm

- Bundle id `com.melondevsolutions.mmail`.
- Version scheme `2.0.1-m.1`: upstream's version plus our counter. The update check only
  understands this form (`autoupdate-impl-github.ts`).
- "Mailspring ID", "Mailspring Pro" and "Mailspring Basic" keep their name in texts until
  step 4 removes them (`app/src/product-name.ts`).
- The repository is still called `melon-1999/Mailspring`. Renaming it means changing
  `app/src/update-source.ts`; GitHub redirects the old URL.
- The reminder mail no longer ends with "--The Mailspring Team".
- OpenRouter no longer gets a referer URL, only `X-Title: M-Mail`.

## Still says Mailspring on purpose

- Default container folder for new accounts on plain IMAP servers is the IMAP folder
  `Mailspring` (`containerFolderDefault`, placeholder in Preferences > Mail). Existing
  accounts have their folders under that name on the server, so a new default must not
  touch them. The sidebar shows this folder under each account.
- URL scheme `mailspring://`, module names, class names, file names, `edgehill.db`.
- Screenshot mode's window title (`internal_packages/screenshot-mode`).
- The menu bar in dev mode shows "Electron"; only a packaged build shows the app's name.

## Step 4: website calls (analysis section 2)

Done:
- Help menu opens the help page inside the app (plugin `app/internal_packages/help`, a tab
  in Preferences); "Getting Started Guide" and "Community" are gone.
- Docs links in dialogs and onboarding point to the provider's own help page (Google,
  Microsoft, Yahoo) or are removed (search tips, templates guide, password error, crash
  dialog, default mail client on Linux).
- After a Google or Microsoft sign-in the browser shows a local "You are signed in" text
  instead of being sent to `id.getmailspring.com/oauth/finished`.
- Onboarding no longer has the Mailspring ID sign-in page, the newsletter box or the
  "Mailspring Pro" page. Preferences no longer has the Subscription tab. With that there is
  no way left to sign in to a Mailspring ID from the app.
- The signature editor no longer asks `logo.getmailspring.com` for a company logo, and
  social links in signature templates are words instead of icons loaded from
  `www.getmailspring.com`.

Open:
- Code for the ID server is still there and only unreachable: `mailspring-api-request.ts`
  refuses every request without an identity, and nothing can create one anymore. A config
  copied from an upstream install that already holds an identity would keep the ID
  features alive and call `id.getmailspring.com`. Closing that means making
  `IdentityStore` ignore a stored identity.
- The sync engine is still handed `IDENTITY_SERVER`; what it calls by itself is not checked.
- Plugins that only load with an identity are still in the tree: `link-tracking`,
  `open-tracking`, `thread-sharing`, `activity`. Also `feature-used-up-modal.tsx`,
  `please-subscribe-notif.tsx`, the ID webview code and the Views authoring and sharing
  clients. Decide: delete, or keep for an own server.
- Signatures saved earlier keep what they contain: an old company logo URL or the old
  social icons still load from getmailspring.com for whoever opens the mail. Saving the
  signature again from the editor replaces them.
- Social links as words is a stopgap; icons shipped with the app need own artwork.
- README still is upstream's and links to getmailspring.com.
- The help page's texts exist in English and German only; other languages see English.
  Its texts live in `app/internal_packages/help/lib/help-content.ts` and must follow the
  app when a feature changes.
- The sign-in complete page and two other new texts exist in English and German only.
- Not tested in the app: adding an account (the new sign-in complete page), onboarding from
  an empty data folder.
- `scripts/postinstall.js` still downloads the sync engine from upstream's S3 bucket.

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
- productName: option 1, 2 or 3 above?
- Is the bundle id `com.melondevsolutions.mmail` right?
