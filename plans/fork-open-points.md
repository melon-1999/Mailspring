# This fork of Mailspring: state and open points

The app is a modified Mailspring and keeps the name. An own name was tried and dropped
(see "Why the app keeps its name").

## What differs from upstream

- No calls to the Mailspring website. No Mailspring ID: `MAILSPRING_ID_ENABLED` in
  `app/src/mailspring-id.ts` is false, so a stored identity is ignored, the plugins that
  need one (`link-tracking`, `open-tracking`, `thread-sharing`, `activity`) never load and
  the sync engine gets no identity server. Their code stays in the tree, switched off.
- Onboarding has no Mailspring ID page, newsletter box or "Mailspring Pro" page;
  Preferences has no Subscription tab.
- Updates come from the GitHub releases of `melon-1999/Mailspring`
  (`app/src/update-source.ts`, `app/src/browser/autoupdate-impl-github.ts`). The app shows
  that a newer release exists and opens its download; it does not install.
- Crash reports stay on the computer.
- Help is a tab in Preferences (plugin `app/internal_packages/help`), in English and
  German; other languages see English. Its texts live in
  `app/internal_packages/help/lib/help-content.ts` and must follow the app when a feature
  changes.
- A password store the app cannot read no longer ends the session: a dialog offers "Quit"
  (default, keeps the store) or "Sign In Again" (drops it). Accounts without a saved secret
  are not synced and show "Reconnect".
- Builds made without `SIGN_BUILD` are signed ad hoc by `app/build/build.js`.
- `Message-ID` of new mail ends in the sender's own domain.
- Docs links point to the provider's own help page (Google, Microsoft, Yahoo) or are gone.
  The signature editor loads no company logo, and social links in signature templates are
  words instead of icons from `www.getmailspring.com`.
- README, CONTRIBUTING, SECURITY and the licence page describe a modified Mailspring and
  keep upstream's copyright notice, as the GPL requires. The owner of the changes is named
  "MelonDevSolutions".

## Why the app keeps its name

Upstream's prebuilt sync engine exits with code 2 unless the path of its own executable
contains "mailspring", in any case. The source says why (`MailSync/main.cpp` in
`Foundry376/Mailspring-Sync`, release builds only): "prevent re-use of Mailspring-Sync in
products / forks not called Mailspring". A packaged app under another name stopped at
launch with "We encountered a problem with your local email database ... mailsync: 2"; the
dev app hid this because the checkout lies in a folder named `Mailspring`.

The lock is upstream's deliberate choice and was not worked around. An own name needs an
own build of the engine from a fork of that repository (GPL-3.0) without the check. The
visible name sits in one constant, `PRODUCT_NAME` in `app/src/product-name.ts`, which
`localized()` applies to every text; a rename is that constant plus `productName` and
`appBundleId` in `app/package.json`, and a new data folder.

Consequences of the shared name:
- This app and upstream's Mailspring use the same data folder, keychain entry and bundle
  id. Do not run both on one Mac.
- It is a modified app under upstream's name; the licence page and README say so.

## Checked on 2026-12-11

- `npm test`, lint and typecheck pass.
- Dev app: both accounts sync from `Mailspring-dev`.
- Packaged `Mailspring.app` (version 2.0.1-m.1, unsigned): starts into onboarding, the
  engine runs, and "Check for Updates" answers "no update available".
- Not tested: adding an account in the packaged app, onboarding past the welcome page, the
  sign-in complete page after a Google or Microsoft sign-in.

## Open before a first release

- No release exists, so no update can be offered. Version scheme: upstream's version plus
  an own counter, `2.0.1 < 2.0.1-m.1 < 2.0.2`; the update check only understands this form.
- CI (`.github/workflows/build-*.yaml`) still uploads builds to upstream's S3 bucket with
  secrets this repo lacks. Replace with "create GitHub release, attach the zip". Only
  macOS is built and used; the Windows and Linux workflows can go.
- Unsigned builds: the first start of a downloaded zip needs System Settings > Privacy &
  Security > "Open Anyway", and because an ad-hoc signature differs in every build, macOS
  asks for the login password before the app may read "Mailspring Safe Storage" after each
  update.
- `app/src/browser/autoupdate-impl-win32.ts` is unused. Delete it, or keep it for signed
  Windows builds.

## Sync engine: what it does on its own

Read from the source of `Foundry376/Mailspring-Sync`, which the `mailsync` submodule pins.
None of this can change without an own build.

- `X-Mailer: Mailspring` on every sent mail and on calendar invitations
  (`MailSync/TaskProcessor.cpp`, `setUserAgent`).
- IMAP ID (RFC 2971): name "Mailspring", vendor "Foundry 376", support address
  `support@getmailspring.com` (`MailSync/MailUtils.cpp`). MailCore sends it only to
  Coremail servers.
- `IDENTITY_SERVER` must be set or the engine exits. The app passes the placeholder
  `unknown`. Calls that used it:
  - `/api/resolve-dav-hosts` with the mail domain and IMAP host of each plain IMAP account,
    also without a Mailspring ID (`MailSync/DAVWorker.cpp`). It now fails, so such accounts
    get no CardDAV and CalDAV discovery. Gmail accounts are not affected. To get discovery
    back without Mailspring's server: answer that one request from inside the app (DNS SRV
    lookup with Node) and point `IDENTITY_SERVER` at it.
  - Metadata sync and feature usage: only with an identity, so never.
  - `--mode install-check` pings `IDENTITY_SERVER/ping`; the app never uses that mode.
- The engine's binary comes from `mailspring-builds.s3.amazonaws.com` at `npm install`
  (`scripts/postinstall.js`).

## Links to upstream that stay

- Preferences > Appearance "Create a Theme" and the plugin dialog open
  `github.com/Foundry376/Mailspring-Theme-Starter` and `...-Plugin-Starter`, on a click.
- The licence page links to Mailspring-Sync's licence.
- Code that is switched off with Mailspring ID still names `getmailspring.com`.
- `remove-tracking-pixels` and the signature picker match `getmailspring.com` in mail they
  read; they do not call it.
- Signatures saved before the change keep what they contain: an old company logo URL or
  the old social icons still load from getmailspring.com for whoever opens the mail.
  Saving the signature again from the editor replaces them.

## Later: silent updates like upstream's

Upstream asks its own server (`updates.getmailspring.com`), which answers with the address
of a zip on S3; Electron's updater (Squirrel.Mac) downloads it, checks that it carries the
same Developer ID signature as the running app, and swaps the app on restart. Squirrel
refuses any update without that signature, so signing comes first. A Developer ID exists;
signing was put off.

No server is needed: Squirrel can read a static JSON feed (`serverType: 'json'` in
`autoUpdater.setFeedURL`), and both that file and the zip can be assets of a GitHub release.

To do:
- Sign and notarise the build. `build.js` does both with `SIGN_BUILD=true` and the
  `APPLE_*` variables. Needed on the build Mac: the "Developer ID Application" certificate
  in the keychain, the team id, and an app-specific password for notarisation, set by the
  owner as an environment variable.
- A signed build must not carry upstream's bundle id `com.mailspring.mailspring`: choose
  an own one in `app/package.json` and in `app/build/resources/mac/entitlements.plist`,
  which also names upstream's team id. The provisioning profile upstream uses for its
  restricted entitlements needs an own one, or those entitlements go.
- Updater: keep the GitHub check, hand download and install to Squirrel.
- Build writes the JSON feed next to the zip; a release carries both.

## Later: own sign-in name at Google and Microsoft

Google's sign-in page says "Mailspring" because the name belongs to the OAuth client. The
client ids are upstream's: `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` and `O365_CLIENT_ID` in
`app/internal_packages/onboarding/lib/onboarding-constants.ts`.

- Google: own Cloud project with the Gmail API, a consent screen, an OAuth client of type
  "Desktop app"; put its id and secret into the constants.
- IMAP access needs the scope `https://mail.google.com/`, which Google treats as
  restricted. Unverified, the project is limited to 100 users and shows "Google hasn't
  verified this app"; in testing mode the sign-in also expires every 7 days. Open to
  everyone needs Google's verification and a yearly security assessment (CASA).
- Microsoft: own app registration in Azure, without such an assessment.
- Accounts signed in with upstream's client must sign in again after the switch.

## Later, optional

- Own build of the sync engine: own name, own `X-Mailer`, local DAV lookup, no download
  from upstream's bucket.
- Own icon, and icons for the social links in signature templates.
- The new texts of this fork in more languages than English and German.
