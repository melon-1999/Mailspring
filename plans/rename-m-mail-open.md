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
- About window copyright, licence page, README, CONTRIBUTING, SECURITY, issue templates:
  done. The owner is named "MelonDevSolutions"; Mailspring's copyright notice stays, as
  the GPL requires.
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

Unsigned build (`npm run build`, no `SIGN_BUILD`): makes `app/dist/M-Mail.zip` with
`M-Mail.app`, bundle id `com.melondevsolutions.mmail`, ad-hoc signed by `build.js` so the
bundle's seal is valid. Checked with `plutil` and `codesign --verify --deep --strict`.

Open:
- The packaged app has not been started. Its first start copies `Mailspring` to `M-Mail`
  in Application Support and asks to sign in again.
- An ad-hoc signature differs in every build, so after each update macOS asks for the login
  password before M-Mail may read "M-Mail Safe Storage". A Developer ID signature ends that.
- The old data folder is never deleted. Remove `Mailspring-dev` by hand once M-Mail has
  run fine for a while.
- Windows and Linux still build as Mailspring: `Mailspring.exe`, `Mailspring.lnk`,
  `registeredAppUser=Mailspring`, `com.squirrel.mailspring.mailspring`, `.desktop` file.
- `app/build/resources/mac/entitlements.plist` carries upstream's team id and bundle id;
  it only matters once builds are signed.

## productName and Mailspring ID (done)

- `productName` in `app/package.json` is `M-Mail`. Electron names the keychain entry after
  it, so saved passwords now sit behind "M-Mail Safe Storage"; a blob written as Mailspring
  is unreadable.
- An unreadable blob no longer stops the app: a dialog offers "Quit" (default, keeps the
  blob) or "Sign In Again" (drops it). Accounts without a saved secret are not synced and
  show "Reconnect" (`app/src/key-manager.ts`, `hasSavedSecret` in `mailsync-bridge.ts`).
- Mailspring ID is switched off by `MAILSPRING_ID_ENABLED` in `app/src/mailspring-id.ts`:
  a stored identity is ignored, the plugins that need one never load, and the sync engine
  gets no identity server. The code stays for an own server later.
- Seen in the dev app: the dialog, the app going on after "Sign In Again", both accounts
  asking for a reconnect. Not done: the sign-in itself (the owner's password).
- The dev folder's config from before this step is kept as
  `M-Mail-dev/config.before-productname.json`; the old "Mailspring Safe Storage" keychain
  entry is untouched. Delete both once the accounts are signed in again.

Open:
- Linux `app.setName('Mailspring')` and the Windows names are unchanged (macOS only).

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
- The sync engine no longer gets `IDENTITY_SERVER`; what it would call by itself with one
  is not checked.
- The ID plugins and their code stay in the tree, switched off: `link-tracking`,
  `open-tracking`, `thread-sharing`, `activity`, `feature-used-up-modal.tsx`,
  `please-subscribe-notif.tsx`, the ID webview code and the Views authoring and sharing
  clients.
- Signatures saved earlier keep what they contain: an old company logo URL or the old
  social icons still load from getmailspring.com for whoever opens the mail. Saving the
  signature again from the editor replaces them.
- Social links as words is a stopgap; icons shipped with the app need own artwork.
- The help page's texts exist in English and German only; other languages see English.
  Its texts live in `app/internal_packages/help/lib/help-content.ts` and must follow the
  app when a feature changes.
- The sign-in complete page and two other new texts exist in English and German only.
- Not tested in the app: adding an account (the new sign-in complete page), onboarding from
  an empty data folder.
- `scripts/postinstall.js` still downloads the sync engine from upstream's S3 bucket.

## Later: silent updates like Mailspring's

Wanted, not started. Upstream asks its own server (`updates.getmailspring.com`), which
answers with the address of a zip on S3; Electron's updater (Squirrel.Mac) downloads it,
checks that it carries the same Developer ID signature as the running app, and swaps the
app on restart. Squirrel refuses any update without that signature, so signing comes first.

No server is needed: Squirrel can read a static JSON feed (`serverType: 'json'` in
`autoUpdater.setFeedURL`), and both that file and the zip can be assets of a GitHub release.

To do:
- Sign and notarise the build. `build.js` already does both with `SIGN_BUILD=true` and the
  `APPLE_*` variables. Needed on the build Mac: the "Developer ID Application" certificate
  in the keychain, the team id, and an app-specific password for notarisation, set by the
  owner as an environment variable.
- `app/build/resources/mac/entitlements.plist`: own team id and bundle id. The provisioning
  profile upstream uses for its restricted entitlements needs an own one, or those
  entitlements go.
- Updater: keep the GitHub check, hand download and install to Squirrel
  (`autoupdate-impl-github.ts`, `autoupdate-manager.ts`).
- Build writes the JSON feed next to the zip; a release carries both.
- The first signed build still has to be installed by hand. From then on there is no
  "Open Anyway" and no keychain prompt after an update.

## Later: own sign-in name at Google and Microsoft

Left as it is for now. Google's sign-in page says "Mailspring" because the name belongs to
the OAuth client, not to any text in this repo. The client ids are upstream's:
`GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` and `O365_CLIENT_ID` in
`app/internal_packages/onboarding/lib/onboarding-constants.ts`.

To show "M-Mail":
- Google: own Cloud project with the Gmail API, a consent screen named M-Mail, an OAuth
  client of type "Desktop app"; put its id and secret into the constants.
- IMAP access needs the scope `https://mail.google.com/`, which Google treats as
  restricted. Unverified, the project is limited to 100 users and shows "Google hasn't
  verified this app"; in testing mode the sign-in also expires every 7 days. Open to
  everyone needs Google's verification and a yearly security assessment (CASA).
- Microsoft: own app registration in Azure, without such an assessment.
- Accounts signed in with upstream's client must sign in again after the switch.

## Sync engine (Mailspring-Sync): what it carries of Mailspring

Read from the source of `Foundry376/Mailspring-Sync` (GPL-3.0), which the `mailsync`
submodule pins. None of this can change without an own build of the engine.

- `X-Mailer: Mailspring` on every sent mail and on calendar invitations
  (`MailSync/TaskProcessor.cpp`, `setUserAgent`). Invitations also use the MIME boundary
  `----=_Mailspring_...`.
- IMAP ID (RFC 2971): name "Mailspring", vendor "Foundry 376", support address
  `support@getmailspring.com` (`MailSync/MailUtils.cpp`). MailCore sends it only to
  Coremail servers.
- `IDENTITY_SERVER` must be set or the engine exits. M-Mail passes the placeholder
  `unknown`. Calls that used it:
  - `/api/resolve-dav-hosts` with the mail domain and IMAP host of each plain IMAP account,
    also without a Mailspring ID (`MailSync/DAVWorker.cpp`). It now fails, so such accounts
    get no CardDAV and CalDAV discovery. Gmail accounts are not affected. To get discovery
    back without Mailspring: answer that one request from inside the app (DNS SRV lookup
    with Node) and point `IDENTITY_SERVER` at it, or build the engine with a local lookup.
  - Metadata sync and feature usage: only with an identity, so never.
  - `--mode install-check` pings `IDENTITY_SERVER/ping` and connects to `imap.gmail.com`
    and `smtp.gmail.com`. The app never starts the engine in that mode.
- The engine's binary comes from `mailspring-builds.s3.amazonaws.com` at `npm install`
  (`scripts/postinstall.js`).

## Links to upstream that stay

- Preferences > Appearance "Create a Theme" and the plugin dialog's "Create a Plugin" open
  `github.com/Foundry376/Mailspring-Theme-Starter` and `...-Plugin-Starter`. They are
  upstream's templates and still fit; opened only on a click.
- The licence page links to Mailspring-Sync's licence.
- Code that is switched off with Mailspring ID still names `getmailspring.com`.
- `remove-tracking-pixels` and the signature picker match `getmailspring.com` in mail they
  read; they do not call it.

## Later, optional

- Own build of the sync engine (fork of `Foundry376/Mailspring-Sync`): removes the download
  from `mailspring-builds.s3.amazonaws.com` at `npm install` and gives control over
  `X-Mailer`.
- Apple Developer ID, signing and notarisation.

## Decisions (2026-12-10)

- Platforms: macOS only. Windows and Linux names, icons and packaging stay as they are.
- Apple Developer ID: exists. Signing and notarisation are possible; with them, silent
  in-place updates (analysis section 3, option B).
- Plugins that need a Mailspring ID (`link-tracking`, `open-tracking`, `thread-sharing`,
  `activity`, the subscription notices): switch off, keep the code. `IdentityStore` must
  ignore a stored identity so a copied upstream config cannot bring them back.
- productName: option 2. Set it to `M-Mail` and sign in to every account once. Before
  that, key-manager's hard stop needs a "sign in again" path.
- Icon: later. Mailspring artwork stays for now.
- Name check for "M-Mail" (products, trademarks): not wanted.
- Repository keeps the name `melon-1999/Mailspring`.
- Bundle id `com.melondevsolutions.mmail` is confirmed.
- No signing for now, although a Developer ID exists: builds are unsigned, updates stay
  manual (notice in the app, download, replace the app). macOS asks for "Open Anyway" in
  System Settings > Privacy & Security after each new download.
