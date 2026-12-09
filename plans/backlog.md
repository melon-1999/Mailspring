# Backlog

Changes we want for this fork but have not scheduled yet. Each entry says what is wrong, where
it lives, and what a fix involves.

## Translate the text inside the Views starters

The cards on the Views page are translated (`views/lib/home/starter-text.ts`), and a View
added from a starter takes the translated name. The Views themselves are still English: each
`app/internal_packages/views/starters/<id>/View.jsx` has its own headings and labels ("To do",
"Waiting", "Done", …). Views run apart from the app and have no `localized()`, so this needs a
way to pass strings or the interface language into the View API. Until then the Board card
names its columns in German while the Board shows them in English.

## Other open findings

- **Calendar search placeholder clipped.** `localized('Search events')` is translated
  ("Termine durchsuchen"), but the field in
  `app/internal_packages/main-calendar/lib/core/event-search-bar.tsx` is too narrow and German
  shows "Termine durchsucher". CSS width.
- **24-hour clock off by default in German.** Preferences > General shows "Use 24-hour clock"
  off under a German interface; the default could follow the locale.
- **Mailspring ID pages are English.** "Disable Cloud Features?" and the sign-up form are served
  by `id.getmailspring.com` and cannot be translated here. Since onboarding skips them they only
  appear when signing in from Preferences > Subscription.
- **Mailspring ID page script error.** That same page throws
  `Cannot set properties of null (setting 'innerHTML')` from its `onStartLoadingSpinner` when a
  form without `.loader-container` is submitted. Server code; only a client-side override of the
  page's function could hide it.
- **Specs depend on the system language.** With macOS set to German, 6 specs in
  `app/internal_packages/onboarding/specs` (certificate dialog) and 3 in
  `app/internal_packages/thread-list/specs/thread-list-context-menu-spec.ts` fail because they
  expect English menu and dialog text. The spec runner should force English.
- **"Unsubscribe" is "Abmelden" in German.** Gmail and most German newsletters say "Abbestellen";
  "Abmelden" reads like signing out of the app. Affects the message header link and the thread
  list chip (`app/lang/de.json`).
- **Unread spam rows have no snippet.** A thread's snippet is filled when the sync engine has
  fetched a message body, and it does not fetch bodies in Spam until a mail is opened (in the
  dev database every unread spam thread has an empty snippet and no `MessageBody` row). Gmail
  shows a snippet on every row. Needs Mailspring-Sync to fetch spam bodies, or the list to ask
  for the bodies of the rows in view.
- **Gmail sign-in uses Mailspring's Google app.** `GMAIL_CLIENT_ID` / `GMAIL_CLIENT_SECRET` belong
  to upstream Mailspring. A fully independent fork needs its own Google OAuth client.
- **"Launch on system startup" is on in the dev build.** Check whether `npm start` registers the
  dev Electron binary as a login item.
- **"Inbox" is never translated for IMAP/Gmail folders.** `Category.displayName`
  (`app/src/flux/models/category.ts`) returns the literal `'Inbox'` for the `INBOX` path, so the
  sidebar and the label chips in the thread list show English "Inbox" under a German interface.
  The role table above it already has `localized('Inbox')`; `displayName` should use it. Also
  check the German term: de.json has "Eingang", Gmail and most German clients say "Posteingang".

## Code changes found while building ui-gmail

Theme-only work is tracked in `plans/gmail-look.md`. These need code:

- **Sender photos in the conversation.** Messages show a colored initial
  (`message-list/lib/sender-avatar.tsx`, setting `core.reading.senderAvatars`). Gmail shows the
  sender's profile photo where it has one. A local source would be the photo in a CardDAV
  contact's vCard (`contacts/lib/ContactInfoMapping.ts` reads it); remote lookups (Gravatar,
  as `ContactProfilePhoto` does) would tell a third party whose mail is being read.
- **Toolbar button look cannot be themed with variables.** `@toolbar-btn-fill-darwin`,
  `@toolbar-btn-edge-darwin`, `@toolbar-btn-radius-darwin` and the hover/active fills are declared
  in `app/static/style/workspace.less`, not in `base/ui-variables.less`, so a theme cannot
  override them and has to repeat selectors instead (as `ui-gmail/styles/gmail-toolbar.less`
  does). Moving them to `ui-variables.less` makes them theme variables.
- **Composer footer colors are not theme variables.** The footer background is set per context
  inside `app/internal_packages/composer/styles/composer.less` (`@action-bar-bg` as a local
  variable, plus the `.action-bar-cover-gen()` mixin for the fade over the plugin buttons). A
  theme cannot reach either and has to repeat every selector and its own copy of the mixin
  (`ui-gmail/styles/gmail-composer.less`). A `@composer-action-bar-bg` variable in
  `base/ui-variables.less` would replace that.
- **A new theme variable needs an app restart in dev.** Adding `@gm-sidebar-width` to
  `ui-gmail/styles/ui-variables.less` and reloading the window showed "Error compiling Less
  stylesheet … variable @gm-sidebar-width is undefined"; a full restart compiled it. less-cache
  (`app/src/compile-cache-less.ts`) seems to keep the import-path files it read at launch, so
  Developer > Reload picks up edits to the importing file but not to `ui-variables.less`. Worth
  confirming and fixing, since the dialog offers to reset the theme.
- **Icons outside the Gmail themes come from mixed sets.** ui-gmail and ui-gmail-dark draw
  Google's Material Symbols (Apache-2.0) for every mail icon through
  `ui-gmail/styles/gmail-icons.less`, which masks over Mailspring's PNGs by file name. The other
  themes still mix glyph groups: hover Archive and Trash use `thread-list-quick-actions/` (44px),
  hover Mark read/unread uses the 32px toolbar glyphs scaled up. In the Gmail themes, the file
  type icons on attachments and the illustrations in the snooze, send-later, reminder,
  translation and contact dialogs (`ic-*-modal`) are still Mailspring's.
- **Icons that are still not Material Symbols in ui-gmail** (audit of 2026-12-09, Views left out):
  - Contacts styles still set `stroke-width: 1.5` on `svg` (`contacts/styles/index.less`, three
    rules). `SVGIcons` draws filled Material glyphs now, so the rules do nothing and can go.
  - Images referenced from LESS, not `RetinaImg`: swipe actions (`swipe/icon-swipe-*`), the
    notification chevron (`notifications/assets/minichevron`), the menu checkmark, the rich
    text tooltip buttons (`composer/tooltip-*`).
  - Plugins that need a Mailspring ID and so never load here: activity (`activity/*`),
    send reminders (`ic-timestamp-reminder`).
  - Kept on purpose: provider logos, the app icon, file type icons and illustrations
    (`activity-list-empty`, `composer-drop-to-attach`, `pro-feature-*`).
- **The popout composer has no in-window header.** Gmail's compose window has a tinted
  "New message" bar (`#f2f6fc`, 40px, title 14px/500) with minimize, full-screen and close
  buttons. Mailspring's popout composer uses the native title bar, so a theme cannot add one.
- **Inbox tabs: count and accuracy.** The thread count in the header bar
  (`thread-list/lib/thread-list-header-bar.tsx`) comes from `ThreadCountsStore` and shows the
  whole inbox while a category tab is open; a per-tab count needs its own `COUNT` query. The
  heuristic in `thread-list/lib/inbox-tabs/inbox-category-rules.ts` leaves some marketing mail
  in Primary (senders like `jeff@turso.tech`, shops without `List-Unsubscribe` stored) and puts
  a shop's password reset into Promotions. Gmail's real categories need Mailspring-Sync to
  store them.
- **Specs that look up controls by English labels fail under a German UI.** With
  `core.intl.language` resolving to German, `message-list/specs/thread-popout-actions-spec`
  (10 failing) and `thread-list/specs/thread-list-context-menu-spec` (3 failing) search for
  "Move Actions", "Archive" and similar English titles and find nothing. They should compare
  against `localized(...)` or force English in the spec setup.
- **"Mark as %@" builds sentences from fragments.** The context menu, quick actions in other
  places and the shortcut list (`displayed-keybindings.ts`) still call
  `localized('Mark as %@', localized('Unread'))`, which gives "Als Ungelesen markieren" in
  German. The toolbar, hover actions and popout window use the full keys `Mark as Read` and
  `Mark as Unread`.
- **Sender logos (BIMI).** Gmail shows brand logos beside senders such as HBO Max from BIMI: a
  DNS TXT record `default._bimi.<domain>` (for HBO on `hbomax.com`) names an SVG logo and a
  Verified Mark Certificate, and Gmail shows it only when the message passes DMARC with an
  enforcing policy. Mailspring shows letter avatars (`message-list/lib/sender-avatar.tsx`). Showing
  BIMI logos needs a DNS lookup, an SVG Tiny PS fetch and cache, and the DMARC result from the
  message's `Authentication-Results` header, which Mailspring-Sync does not store; without that
  check a spoofed sender would get the real brand's logo.
- **Drafts sort order.** Drafts now list conversations (`DraftsMailboxPerspective` in
  `app/src/mailbox-perspective.ts`), ordered by `lastMessageReceivedTimestamp`. Mailspring-Sync
  leaves drafts out of a thread's timestamps, so a conversation holding only a draft sorts as 0,
  below every reply draft; the row shows the draft's own date instead. Sorting by the newest draft
  needs a draft timestamp on Thread from the sync engine. The same engine stores "No Subject" for
  an empty subject (`Utils.hasSubject` hides it in the UI), so a draft sent without editing the
  subject still goes out as "No Subject".
- **A new draft has no conversation at first.** The sync engine saves a draft as a message with
  an empty `threadId` and gives it a thread (`t:<message id>`) later; when is not clear from the
  app side. Until then the Drafts view, which lists conversations, cannot show it as a row, so
  `thread-list/lib/drafts-bar.tsx` lists such drafts above the rows. Once the trigger is known,
  check whether the bar and the row can ever show the same draft twice.
- **`send-later-status.tsx` is dead code.** It registers for `DraftList:DraftStatus`, a role of
  the removed draft-list plugin. The drafts bar shows the time and "Unschedule Send" instead.
- **21 specs fail when the interface language is German.** `npm test --
  --spec-file-pattern='signature|draft-store|send-draft'` fails the same 21 specs with and
  without the signature picture change: `send-draft-task-smtp-auth-spec.ts` expects English
  error text, and `preferences-signatures-spec.tsx` and the photo picker spec look controls up
  by English labels. The spec runner should pin the language to English.
- **A signature picture kept on this computer shows as missing after Undo Send.** Sending turns
  its `file:` URL into `cid:` (`app/src/signature-images.ts`), and the signature block in the
  editor renders its HTML as it is, without resolving inline attachments. The mail still carries
  the picture.
- **Deleting a signature leaves its picture behind.** `saveSignatureImage` writes into
  `<configDir>/signature-images/`, and nothing removes the file when the signature is deleted
  or gets another picture.
- **The translation banner names the language in English.** With a German interface it reads
  "Mailspring hat diese Nachricht in German übersetzt." and "Von Turkish nach German
  übersetzen?"; the language names in `translation/lib` are not passed through `localized`.
- **Address book contacts sync only on the first calendar pass.** The sync engine logs
  "Calendar sync pass 1, with contacts" at launch and later passes skip contacts, so a contact
  added in Google shows up after a relaunch.
