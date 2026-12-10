# Rename to M-Mail, cut the Mailspring website, updates from our repo

Analysis only. Nothing in the code has been changed for this yet.

Scope of the search: `app/`, `scripts/`, `.github/`, root files. Not covered: the sync
engine source (`mailsync` is an empty submodule here; the binary is downloaded prebuilt),
so anything the engine itself sends or prints is listed as "not checked".

## 1. The name

"Mailspring" appears in 282 source files under `app/src`, `app/internal_packages`,
`app/menus`, `app/static`. Most of that is identifiers (`MailspringStore` 117 times,
`MailspringWindow`, `mailspring-exports`, ...), which no user ever sees.

Recommendation: rename everything a user can see, keep every identifier. Renaming
identifiers gains nothing and makes each later merge from upstream conflict.

### 1a. Change (visible)

| Where | What is there now | Proposal |
| --- | --- | --- |
| `app/package.json:3` `productName` | `Mailspring` | `M-Mail`. Drives the built app's name, Dock name and installer names (`build.js:497`, `:531`). |
| `app/package.json:11` `description` | "The best email app for people and teams at work" | Own one-liner. |
| `app/src/browser/main.js:297` `app.setName('Mailspring')` | App name at runtime | `M-Mail`. |
| `app/src/browser/main.js:95` | `--help` text | Reword. |
| `app/menus/darwin.js:7-8` | Menu bar title `Mailspring` | `M-Mail`. In dev mode macOS shows "Electron" here regardless; only a packaged build shows the real name. |
| `app/menus/*.js` | "About Mailspring", "Hide Mailspring", "Mailspring Help", "Mailspring Community" | Covered by the language-file rule below; the Community entry goes away (section 2). |
| `app/src/browser/mailspring-window.ts:121` | Default window title | `M-Mail`. |
| `app/src/flux/stores/message-store.ts:227` | Window title "Mailspring · subject" | `M-Mail · subject`. |
| `app/static/index.html`, `db-migration.html`, `db-vacuum.html` | `<title>` | `M-Mail`. |
| `app/src/browser/application.ts:450` | "Welcome to Mailspring" | Via language files. |
| `app/lang/*.json` | 151 strings contain the name, in each of 109 language files | Do not edit 109 files. Put the product name in one constant and let `localized()` replace "Mailspring" in the looked-up string. One place, all languages, and upstream language updates keep merging. Strings about "Mailspring ID" and "Mailspring Pro" need a decision first (section 2c): they should disappear with the feature, not be renamed. |
| `app/src/error-logger.js:163-164` | Crash reporter product and company | Goes away with the crash upload (section 2a). |
| `app/src/browser/openrouter.ts:14` | `X-Title: Mailspring`, `HTTP-Referer: https://getmailspring.com` sent to OpenRouter | `X-Title: M-Mail`, referer to our repo URL or dropped. |
| `app/build/resources/mac/extra.plist` | "Mailspring checks Focus mode status ..." (macOS permission text) | Reword. |
| `app/build/build.js:270` | Protocol display name "Mailspring Protocol" | `M-Mail Protocol` (name only, scheme stays). |
| `app/build/build.js:283`, `:502` | Copyright "Foundry 376, LLC", maintainer `support@getmailspring.com` | Add our own line. The original copyright notice must stay somewhere (GPLv3), for example in the About window and LICENSE. |
| Icons: `app/build/resources/mac/mailspring.icns`, `mailspring.icon`, `win/*.ico`, `*.png`, `linux/icons`, `DMG-Background.png`, tray icons under `internal_packages/system-tray/assets` | Mailspring artwork | Own icon. File names can stay. |
| `app/build/resources/linux/*` (`Mailspring.desktop.in`, `mailspring.metainfo.xml.in`, debian, redhat) | Linux package metadata | Only if we ship Linux. Otherwise leave. |
| `README.md`, `CONTRIBUTING.md`, `.github/ISSUE_TEMPLATE/config.yml` | Upstream project text and links | Short own README that says what the fork is and credits Mailspring. |

### 1b. Keep (internal)

| What | Why keep |
| --- | --- |
| Module names `mailspring-exports`, `mailspring-component-kit`, `mailspring-store`; classes `Mailspring*`; file names | Hundreds of edits, zero visible effect, permanent merge conflicts. |
| `app/package.json:2` `"name": "mailspring"` | npm package name; scripts and lockfile depend on it. |
| URL scheme `mailspring://` (`build.js:270`, `MailspringProtocolHandler`) | Used for internal resources and deep links. A second scheme `mmail://` can be added later if we want our own links. |
| Sync engine binary name and its `IDENTITY_SERVER` env (`mailsync-process.ts:220`) | Prebuilt from upstream. |
| Database file `edgehill.db` | Already not branded. |

### 1c. Decide (has side effects)

| What | Effect of changing | Proposal |
| --- | --- | --- |
| Data folder `Mailspring` / `Mailspring-dev` / `Mailspring-spec` (`main.js:46-51`) | A new folder means an empty app: accounts, settings, signatures, cache gone unless we copy the old folder once on first start. Keeping it means M-Mail and a real Mailspring install on the same Mac share one folder and fight over it. | Change to `M-Mail` and add a one-time copy from the old folder if the new one does not exist. |
| Bundle id `com.mailspring.mailspring` (`build.js:418`) | macOS ties notification permission, default-mail-client choice, Focus permission and keychain access to it; all are asked again. Keeping it means macOS treats M-Mail and Mailspring as the same app. | Change, for example `com.melondev.mmail`, together with the data folder, in the same release. |
| Keychain entries (`key-manager.ts`; Electron safeStorage names the entry after the app name) | After the app name changes, saved account passwords can become unreadable and have to be typed again once. | Accept; do it in the same release as the two rows above so it happens only once. Not verified how safeStorage behaves on rename; test before release. |
| `default-client-helper.ts:38` | Linux check looks for "Mailspring" in `xdg-mime` output | Follows the `.desktop` file name; change only with the Linux packaging. |
| `draft-factory.ts:69` Message-ID `...@getmailspring.com` | Every sent mail carries this domain in its `Message-ID` header. | Use the sender's own domain (`...@gmail.com` for a Gmail account). That is also what other clients do. |
| `X-Mailer` / `User-Agent` header of sent mail | Set by the sync engine. Not checked. | Check a sent mail's headers; changing it needs our own engine build. |

## 2. Calls to the Mailspring website

Grouped by what happens without the user doing anything.

### 2a. Automatic calls (remove first)

| Where | Host | What it does | Proposal |
| --- | --- | --- | --- |
| `app/src/browser/autoupdate-manager.ts:62-71` | `updates.getmailspring.com` | Checks for updates at start and every 30 minutes. Sends platform, version, Mailspring ID. Would offer upstream builds and replace our fork. | Replace with our repo (section 3). Most urgent of all. |
| `app/src/error-logger.js:165` | `id.getmailspring.com/report-crash` | Uploads native crash dumps. | Remove the upload (`uploadToServer: false`). |
| `app/src/error-logger-extensions/sentry-error-reporter.js:7` | upstream's Sentry project (`sentry.io`) | Sends JS errors from packaged builds (off in dev and spec mode). | Remove the DSN. Optional later: own Sentry project. |
| `app/src/flux/mailspring-api-request.ts:45-46` | `id.getmailspring.com` | Base URL of every Mailspring ID call: identity refresh (`identity-store.ts:216`, `:246`), feature-usage events (`send-feature-usage-event-task.ts`), and the engine's metadata sync via `IDENTITY_SERVER`. | Without an ID nothing should be called. Make `makeRequest` refuse when there is no identity, and do not pass `IDENTITY_SERVER` to the engine then. What the engine calls by itself: not checked. |
| `app/internal_packages/composer-signature/lib/constants.ts:127` | `logo.getmailspring.com/company-logo/<domain>` | Signature editor fetches a company logo for the user's mail domain. | Remove the automatic logo; the user picks a picture (already stored locally by `signature-images.ts`). |
| `app/internal_packages/composer-signature/lib/templates.tsx:8-61` | `www.getmailspring.com/signature-assets/*.gif` | Social icons in signature templates. They are loaded by every recipient who opens the mail. | Ship the icons in the app and embed them like signature pictures, or drop the social-icon templates. |
| `scripts/postinstall.js:69` | `mailspring-builds.s3.amazonaws.com/mailsync/...` | `npm install` downloads the prebuilt sync engine. Developer machines and CI only, not end users. | Keep for now. Cutting it means building the engine ourselves (fork of `Foundry376/Mailspring-Sync`, section 4). |

### 2b. Links the user clicks (replace or remove)

| Where | Target | Proposal |
| --- | --- | --- |
| `app/src/browser/application.ts:518`, `:523`, `:528` | Help menu: docs, quick-start guide, community forum | Help points to our repo's README or wiki. Remove the Community entry. |
| `app/src/browser/autoupdate-impl-base.ts:6` | `getmailspring.com/download` as fallback download page | Our repo's releases page. |
| `app/src/mailsync-process.ts:35`, `:82` | Docs: enable "All Mail" for Gmail; "Mailspring ID is missing required fields" | First: put the two sentences of advice into the error text itself. Second: remove with the ID. |
| `app/src/key-manager.ts:228`, `:234` | Docs: password management error | Explain in the dialog; drop the link. |
| `app/src/package-manager.ts:143`, `:258` | Docs: updating an old N1 theme | Drop the link, keep the message. |
| `onboarding/lib/account-providers.tsx:21`, `:64`; `decorators/create-page-for-form.tsx:279`, `:282` | Docs: Office 365, Yahoo, app passwords | Link to the provider's own help page (Microsoft, Yahoo, Google) instead. |
| `preferences/lib/tabs/workspace-section.tsx:63` | Docs: default mail client on Linux | Drop (Linux only). |
| `thread-search/lib/search-bar-util.ts:20` | Docs: search syntax | Small built-in help popover listing the operators, or drop. |
| `composer-templates/lib/preferences-templates.tsx:123`, `thread-sharing/lib/thread-sharing-popover.tsx:130`, `activity/lib/dashboard/root.tsx:588` | Feature docs | Drop the links. |
| `notifications/lib/items/account-error-notif.tsx:38` | Opens a new forum topic in the upstream community | Remove the button, or point to our repo's issues (issues are currently disabled on the repo). |
| `app/src/browser/mailspring-window.ts:452`, `app/src/components/webview.tsx:176` | "report to support@getmailspring.com" | Reword without the address. |
| `app/internal_packages/views/examples/api-smoke/View.jsx:338` | Demo link | Any neutral URL. |

### 2c. Mailspring ID and Pro (decide as one block)

These only work with an upstream account and upstream servers. Current state of each
feature is in `plans/mailspring-id-status.md`; not rechecked for this analysis.

| Where | Host | Proposal |
| --- | --- | --- |
| `preferences/lib/tabs/preferences-identity.tsx` (lines 50-122, 192, 257) | Docs links, `getmailspring.com/pro` | Remove the Mailspring ID preferences tab. |
| `app/src/components/feature-used-up-modal.tsx:14` | `getmailspring.com/pro` upgrade prompt | Remove the modal; features are not limited. |
| `onboarding/lib/page-authenticate.tsx:11`, `oauth-signin-page.tsx:142`, `newsletter-signup.tsx` | `id.getmailspring.com/onboarding`, `/oauth/finished`, newsletter | Remove the ID sign-in step and the newsletter box. The OAuth "finished" redirect needs a local success page instead. |
| `link-tracking`, `open-tracking` (`package.json`, buttons) | `link.getmailspring.com` | Tracking pixels and link rewriting run through upstream's server. Remove both plugins, or run our own server (larger project). |
| `thread-sharing` (`package.json`, `main.tsx:48`, `:106-148`) | `share.getmailspring.com`, `shared.getmailspring.com` | Remove the plugin. |
| `activity/lib/dashboard/share-button.tsx:78` | Posts a report page to the ID server | Remove the share button. |
| `composer-signature/lib/signature-photo-picker.tsx:221` | Uploads a signature picture to the ID server | Already replaced by local pictures when there is no ID; remove the upload path. |
| `views/lib/agent/client.ts:159`, `views/lib/sharing/client.ts:129`, `application.ts:1124` | Views authoring proxy and Views sharing on the ID server | Views sharing: remove. Views authoring: already runs on the user's own key where set up; remove the proxy path. |
| `app/src/components/webview.tsx`, `evented-iframe.tsx:230` | Embed and special-case ID server pages | Dead once the above are gone. |

### 2d. Keep

| Where | Why |
| --- | --- |
| `remove-tracking-pixels/lib/main.ts:175`, `:183`; `regexp-utils.ts:231` | Recognise Mailspring's own tracking pixels and links in received mail. This protects the user; it calls nothing. |
| Comments citing `community.getmailspring.com`, `phab.mailspring.com`, `sentry.mailspring.com` | Evidence for why code exists. No call. |
| Specs and fixtures | Test data. |

## 3. Updates from our repo

Repo: `melon-1999/Mailspring`, public, no releases yet, issues disabled.

It works. How well depends on code signing.

**What the app does today.** `autoupdate-manager.ts` builds a feed URL on
`updates.getmailspring.com`. macOS hands it to Electron's `autoUpdater` (Squirrel.Mac),
which downloads and installs in place. Linux uses `autoupdate-impl-base.ts`: it only asks
the server, shows the "update available" bar, and opens the download page in the browser.

**Constraint.** Squirrel.Mac only installs an update into an app that is signed with an
Apple Developer ID, and the update must carry the same signature. The build script signs
only when `SIGN_BUILD` and the Apple secrets are set (`build.js:358-399`). Whether we have
a Developer ID is the open question.

| Option | Needs | Result |
| --- | --- | --- |
| A. Notify and download | Nothing but GitHub Releases | App asks `api.github.com/repos/melon-1999/Mailspring/releases/latest`, compares the tag with its own version, shows the existing update bar, and the button opens the release's DMG. User drags the app over the old one. Works unsigned. This is the Linux path used on every platform, with a small adapter because GitHub's answer has a different shape than the upstream update server's. |
| B. Silent in-place update on macOS | Apple Developer ID (99 USD per year), signing and notarisation in CI | Electron's `autoUpdater` with a static feed file (`serverType: 'json'`) uploaded as a release asset, or the free `update.electronjs.org` service for public repos. Same behaviour as today, from our repo. No server of our own. |

Proposal: A now, B once there is a Developer ID. A is also the fallback B needs.

Work for A:
1. `autoupdate-manager.ts`: feed URL to the GitHub API; drop the Mailspring ID from it.
2. A GitHub-flavoured variant of `autoupdate-impl-base.ts`: parse `tag_name`, pick the asset
   for platform and arch, compare versions, emit the same events.
3. Use it on macOS and Windows too while builds are unsigned.
4. `FALLBACK_DOWNLOAD_URL` to `https://github.com/melon-1999/Mailspring/releases/latest`.
5. Version scheme: upstream is at `2.0.1` (`app/package.json:5`). Our tags must sort above
   what is installed; simplest is to keep upstream's number and add our own counter
   (`2.0.1-m.1`, `2.0.1-m.2`), so it stays clear which upstream version a build contains.
6. CI: `.github/workflows/build-macos.yaml` uploads to upstream's S3 bucket with secrets we
   do not have (`AWS_*`, `APPLE_*`, `SENTRY_*`). Replace the upload step with "create
   GitHub release and attach the DMG/zip". The other three workflows only matter if we ship
   Linux or Windows.
7. GitHub's API allows 60 unauthenticated requests per hour per IP. A check every 30
   minutes is fine; no token needed.

## 4. Suggested order

Status: step 1 is done in the app. Updates are read from GitHub Releases of
`melon-1999/Mailspring` (`app/src/browser/autoupdate-impl-github.ts`,
`app/src/update-source.ts`), the crash upload is off and the Sentry reporter is removed.
Still open from section 3: the CI upload to GitHub Releases (item 6), and
`autoupdate-impl-win32.ts` is no longer used.

1. Updates off upstream (section 3, option A) and crash/Sentry upload off (2a). Until then
   a packaged build would offer to replace itself with upstream Mailspring.
2. Visible name and icon (1a), with the language-file substitution.
3. Data folder, bundle id, keychain in one release with a one-time copy (1c).
4. Mailspring ID block (2c) and the remaining links (2b).
5. Later, optional: own sync engine build (removes the S3 download and gives control over
   `X-Mailer`), Developer ID and silent updates.

## 5. Open questions

- Is there an Apple Developer ID? Decides update option A or B.
- Which platforms do we ship: macOS only, or also Windows and Linux?
- Link and open tracking: remove, or keep until an own server exists?
- Icon for M-Mail.
- "M-Mail" has not been checked for existing products or trademarks.
