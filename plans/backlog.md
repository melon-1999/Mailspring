# Backlog

Changes we want for this fork but have not scheduled yet. Each entry says what is wrong, where
it lives, and what a fix involves.

## Translate the Views starters

The nine starters under Views > Templates are English in every language:

| id | Name | Placement |
|---|---|---|
| `daily-briefing` | Daily Briefing | page |
| `family-plans` | Family Plans | page |
| `kanban` | Board | page |
| `newsletters` | Newsletters | page |
| `packages` | Packages | page |
| `people` | People | page |
| `rides` | Rides & Receipts | page |
| `sender-context` | Sender Context | thread-sidebar |
| `week-ahead` | Week Ahead | page |

Each lives in `app/internal_packages/views/starters/<id>/` (`manifest.json`, `View.jsx`,
`mock-data.json`, `poster.png`). The text sits in two places:

1. **Cards on the Views page.** `name` and `description` come from `manifest.json` and render
   unlocalized in `app/internal_packages/views/lib/home/views-home.tsx` (`starter.description`).
   `scripts/format-localizations.js` only collects literal `localized('…')` calls, so
   `localized(starter.name)` alone would have its keys pruned. Options: per-locale fields in the
   manifest, or literal `localized()` calls in a starter catalog. Small change.
2. **Inside each View.** `View.jsx` has its own headings and labels ("To do", "Waiting",
   "Done", …). Views run apart from the app and have no `localized()`. Needs a way to pass
   strings or the interface language into the View API. Larger change.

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
- **New thread list icons come from mixed sets.** All icons are Mailspring's own PNGs in
  `app/static/images`, but from different groups: Archive and Trash on hover use
  `thread-list-quick-actions/` (44px glyphs), Mark read/unread on hover uses
  `toolbar/toolbar-markasread@2x.png` and `toolbar-markasunread@2x.png` (32px glyphs, scaled up,
  slightly different stroke), the select-all arrow uses `format-bar/chevron-dropdown-native@2x.png`
  and refresh uses `preferences/identity/ic-refresh@2x.png`. A matching read/unread glyph in the
  quick-action style, or one icon set for ui-gmail (Gmail uses Material Symbols, Apache-2.0),
  would make them consistent.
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
