# Gmail look

Goal: make the main window look and feel like Gmail on the web, as a new theme plus the few
component changes a theme cannot do. Gmail's logo, name and the "Google Sans" font are not used:
Google Sans is proprietary and cannot ship in the app, so the theme uses Roboto (Apache 2.0) or
Inter, which are close.

Reference values were measured in Gmail web (light, default density, German UI) in December
2026 with the inbox in the default one-column list.

## Reference values

| Element | Gmail |
|---|---|
| App background | `#F8FAFD` |
| Message list | white card (`#FFFFFF`) starting 256px from the left edge, no shadow |
| Row | 40px high, divider `box-shadow: inset 0 -1px 0 rgba(100,121,143,.12)` |
| Unread row | sender, subject and date weight 700, text `#202124` |
| Snippet | `#5F6368`, 14px, 400, after the subject with " - " |
| Date | 12px, right-aligned |
| Search | pill 720×48px, radius 24px, background `#E9EEF6`, text 16px |
| Compose button | 146×56px, radius 16px, background `#C2E7FF`, text `#001D35` 14px/500 |
| Sidebar | 256px wide, items 32px high, 14px |
| Selected folder | pill `#D3E3FD`, radius `0 16px 16px 0`, text 700 `#001D35` |
| Section heading ("Labels") | 16px / 500 |
| Row hover | row lifts with a shadow; drag handle at the left; the date is replaced by Archive, Delete, Mark read/unread, Snooze; an "Unsubscribe" chip when the sender has a list header |
| List toolbar | select-all checkbox with menu, refresh, more; "1–50 of 4,232" and paging at the right, 12px `#5E5E5E` |
| Compose window | 580px wide, radius 20px top, header `#F2F6FC` 40px with title 14px/500 `#041E49` |
| Compose fields | To and Subject 40px each, 16px inset, divider `rgba(100,121,143,.12)`, label 14px `#444746` |
| Send button | split pill 36px, `#0B57D0`, white 14px/500, radius `18px 0 0 18px` and arrow half `0 18px 18px 0` |

Dark mode (Gmail's "Dark" theme, measured December 2026 in the Sent folder) is the theme
`ui-gmail-dark`, which reuses `ui-gmail`'s styles with these colors. Gmail draws its dark rows as
translucent layers; the values below are composited:

| Element | Gmail dark |
|---|---|
| App background | `#111111` |
| Message list card, unread row | `#2C2C2C` (`rgba(51,51,51,.8)` over the frame) |
| Read row | `#161616` (`rgba(0,0,0,.5)` over the card); text 70% white, snippet and date 50% |
| Divider | `inset 0 -1px 0 rgba(255,255,255,.12)` |
| Search | `#474747` (`rgba(241,243,244,.24)`), text 87% white |
| Compose button | stays white, text `#5F6368` |
| Selected folder | `#585858` (`rgba(255,255,255,.3)`), text white 700 |
| Icons | white at 70% |

Gmail keeps the open conversation and the compose window white in its dark theme. `ui-gmail-dark`
draws them on the dark card instead, so a dark interface does not open white panes. The selected
row color is not measured (`#434D5D`, Gmail's dark link blue at 24%).

## 1. Theme only

A new theme package, `app/internal_packages/ui-gmail/` (like `ui-taiga` or `ui-darkside`):
`package.json` with `"theme": "ui"`, `styles/ui-variables.less` importing `base/ui-variables`, and
extra LESS for components. No TypeScript changes.

- **Colors.** Override `@background-primary`, `@background-secondary`, `@text-color`,
  `@text-color-subtle`, `@accent-primary`, `@list-bg`, `@list-selected-bg`,
  `@list-focused-bg` from `app/static/style/base/ui-variables.less` with the values above.
- **Font.** `@font-family-sans-serif: 'Roboto', …`. Roboto must be bundled with the theme (or
  Inter), since macOS does not ship it.
- **Row height and dividers.** `thread-list-item-height-wide` (read through
  `DOMUtils.getWorkspaceCssNumberProperty`, default 36) set to 40; divider as an inset shadow.
- **Unread and read weights**, snippet color and size, 12px date: styles on `.subject`,
  `.snippet`, `.timestamp` in the thread list (see
  `app/internal_packages/thread-list/styles/thread-list.less`).
- **Search as a pill** (48px, radius 24px, `#E9EEF6`): styles for the search bar from
  `app/internal_packages/thread-search/lib/thread-search-bar.tsx`.
- **Compose button** as the large light-blue rounded button: styles for
  `app/internal_packages/composer/lib/compose-button.tsx`.
- **Sidebar**: 32px items, the selected folder as a pill rounded on the right, bold counts,
  "Labels" heading at 16px/500 (`app/internal_packages/account-sidebar/styles/account-sidebar.less`).
- **Message list as a white card** on the `#F8FAFD` background.
- **Hover actions** restyled as Gmail's outline icons, and the row lifting with a shadow on hover
  (`.list-column-HoverActions` rules in `thread-list.less`). New icon images are part of the theme.
- **Label chips** before the subject: `MailLabelSet` is already rendered there; restyle as Gmail's
  small grey rounded chips.

## 2. Already there

- **One-column list without a reading pane**: the default layout (Preferences > Appearance, "Reading Pane Off").
- **Subject and snippet on one line** in the wide list: column `Message` in
  `app/internal_packages/thread-list/lib/thread-list-columns.tsx` renders
  `MailLabelSet`, `.subject`, `.snippet`.
- **Star column** (`ThreadListIcon`, column `★`).
- **Hover actions in place of the date**: column `HoverActions` with Trash and Archive, plus
  Snooze from `thread-snooze` (role `ThreadListQuickAction`).
- **Search at the top**, **Compose at the top left**, **folder sidebar** with unread counts and
  labels.
- **Theme system** with LESS variables and per-theme component styles.

## 3. Code changes

Ordered by how much they add to the Gmail feel.

1. **Done.** **Select-all checkbox** with a menu (All, None, Read, Unread, Starred) above the list. Rows
   already have a checkbox: `MultiselectList` (`app/src/components/multiselect-list.tsx`) adds a
   checkmark column. Only the select-all control is missing.
2. **Done, without paging.** **List toolbar above the rows** like Gmail's: refresh, more, "1–50 of N" and paging. Mailspring
   scrolls one virtual list, so the count can be shown but paging would be cosmetic or dropped.
3. **Done.** **Mark read/unread as a hover action**: a new `ThreadListQuickAction` next to Archive, Trash and
   Snooze (the action exists elsewhere as `ChangeUnreadTask`).
4. **Done.** **"Unsubscribe" chip on hover** for senders with a `List-Unsubscribe` header: the
   `list-unsubscribe` plugin already detects them; it needs a quick-action component.
5. **Done, theme only** (`ui-gmail/styles/gmail-threadlist.less`). **Drag handle** at the left on hover. Rows can already be dragged onto folders; this is a
   visual affordance and could stay theme-only if a pseudo-element is enough.
6. **Done, local heuristic** (`thread-list/lib/inbox-tabs/`, setting
   `core.reading.inboxCategoryTabs`, on by default). **Category tabs** (Primary, Promotions,
   Social, Updates) above the inbox. Gmail does not expose its categories over IMAP, so no
   `CATEGORY_*` labels reach the database, and `category:promotions` as X-GM-RAW cannot filter
   the local query. The tabs therefore sort locally by sender and headers: social network
   domains, then `List-Unsubscribe` or marketing addresses, then automated addresses
   (no-reply, receipts, ...), else Primary. This differs from Gmail's own sorting: some
   marketing mail from personal-looking addresses stays in Primary, and the thread count above
   the list shows the whole inbox, not the open tab. Matching Gmail needs Mailspring-Sync to
   store a message's category.
7. **Done, theme only** (`--account-sidebar-max-width` in `ui-gmail/styles/gmail-frame.less`). **Wider sidebar default** of 256px if the sheet's default width cannot be set from CSS.

## 4. Second comparison (light, mail only)

Gmail web and the dev app side by side on 2026-12-08, light theme, at about 1440px wide: the
inbox, the Sent folder and the conversation "aktueller Stand Datenbank" (read mail only).
Ordered by how much each difference stands out.

### Conversation view

1. **The folder sidebar, Compose and search disappear.** Gmail shows the conversation inside the
   same white card that held the list, with the sidebar, Compose and search still visible.
   Mailspring's one-column mode replaces the whole window with the conversation and puts
   "‹ Gesendet" in the title bar. Code: the list-mode sheet layout in `WorkspaceStore`.
2. **The participant sidebar takes the right quarter.** Gmail has no such panel. It can be
   hidden per window; a Gmail-like default would start it hidden.
3. **Toolbar.** *Look done (theme): plain icons, also while the window is in the background.* Gmail puts plain icons (back, archive, spam, delete, mark unread, move, more)
   and "13 von 25" with arrows at the top of the card. Mailspring shows grouped grey pill
   buttons in the title bar. Theme for the look; code for the position and the counter.
4. **Reply and Forward at the end.** Gmail ends a conversation with "Antworten" and
   "Weiterleiten" pills and an emoji button. Mailspring has one "Eine Antwort schreiben…" pill.
5. **Attachments.** Gmail lists them under "1 Anhang" as 180×120 cards with a preview.
   Mailspring shows a one-line bar with size and a download button.
6. **Sender line.** Gmail shows the full name and the address ("JMInfo
   <albertfloh1999@gmail.com>", "Bowe, Lilian"), "an Lilian ▾" and a long date
   ("Mo., 30. März, 12:58"). Mailspring shows "Sie", "An: Lilian" and "30. März".
   *Done:* the avatar takes the first character of the display name, as Gmail's does ("B"
   for "Bowe, Lilian").
7. **Collapsed messages** are two lines in Gmail (name, then snippet) and one line in
   Mailspring.
8. **Per-message actions.** *Done (theme): reply and its menu are bare icons.* Gmail shows plain star, emoji, reply and more icons. Mailspring
   shows a bordered reply button with a dropdown.
9. **Subject** loses "Re:" in Gmail; Mailspring keeps it (code). *Label chips are grey now
   (theme), as Gmail draws labels without a color.*

### Thread list

10. **Category tabs.** This Gmail account has the tabs turned off, so Gmail shows one list.
    The app shows them because `core.reading.inboxCategoryTabs` defaults to on.
11. **Hover actions.** *Boxes done (theme).* They showed a bordered box around each icon (they are `.btn` elements on the
    white row); Gmail shows plain icons. Snooze is missing because `thread-snooze` needs a
    Mailspring ID. Theme fix for the boxes.
12. **Sent folder rows** in Gmail show "An: Lilian" as the sender and attachment chips under
    the subject. Mailspring shows the participants and a paperclip, plus a reply arrow column.
13. **Gap before the sender.** The star column reserves room for the important marker, so
    senders start 76px further right than in Gmail. Gmail's count is a grey "3" after the
    name; Mailspring writes "(3)".
14. **List bar.** Gmail shows "1–50 von 4.234" with paging arrows; Mailspring shows
    "4.234 Konversationen" (paging was left out on purpose, see section 3).

### Frame and sidebar

15. **Selected folder pill** starts at the window's left edge in Gmail, with icons at 36px and
    labels at 64px. Mailspring's sits right of the nav rail (mail, calendar, contacts, Views)
    and under the account heading, so it starts at 66px.
16. **"Inbox" is English** in the sidebar and in label chips (backlog: "Inbox" is never
    translated).
17. *Done:* **Compose** is 56px high, as Gmail's (it was 48px).

## 5. Third comparison (light, all main views)

Gmail web and the dev app on 2026-12-09, light theme, 1440px wide: inbox, Drafts, Sent, Spam,
an open conversation (Cloudflare, already read) and an empty compose window. The app runs two
Gmail accounts in the unified view, Gmail shows one, so counts differ.

Each point carries a verdict: **change** (small and visible), **optional** (larger, only if the
Gmail feel matters there) or **keep** (different on purpose or good as it is).

### Change

*Done: 1 to 7. Own address shows as "Sie", the app's word for the user ("An: Sie"), not
"Ich". 8 is a sync engine limit, see `plans/backlog.md`.*

1. **Default signature advertises upstream.** A new mail starts with "Gesendet von Mailspring,
   der besten kostenlosen E-Mail-App für die Arbeit". Gmail starts empty. The fork should ship
   no default signature.
2. **Drafts without a recipient show "Sie, Entwurf".** Gmail shows only "Entwurf" in red, and
   "Name, Entwurf" when there is a recipient. Participants column in
   `thread-list/lib/thread-list-columns.tsx`.
3. **A draft row can be bold.** One draft thread is unread and renders bold. Gmail never bolds
   drafts. The drafts perspective should render every row as read.
4. **Sidebar order.** Gmail: Posteingang, Markiert, Zurückgestellt, Wichtig, Gesendet,
   Entwürfe, then "Mehr" with Alle E-Mails, Spam, Papierkorb. The app puts Entwürfe last, after
   Papierkorb, and adds "Ungelesen" second. Moving Entwürfe after Gesendet is the visible part.
5. **"Inbox" is English** in the sidebar, the label chip and the back button of a conversation
   ("‹ Inbox"). Already in `plans/backlog.md`; Gmail says "Posteingang".
6. **Search placeholder reads "Suchen Entwürfe", "Suchen Gesendet", "Suchen Spam".** German
   word order is wrong. Gmail says "In E-Mails suchen"; "In Entwürfe suchen" would fit the
   per-folder text.
7. **Own address as sender.** A mail from the own account shows "albertfloh1999@gmail.com" in
   the list; Gmail shows "Ich". In Sent, Gmail shows "An: Lilian" and "An: mich"; the app shows
   the recipient's name or bare address (second comparison, point 12).
8. **Unread spam rows have no snippet.** Read spam rows show "subject - snippet"; unread ones
   show the subject only. Gmail shows a snippet on every row. Probably the body is not fetched
   yet for spam; needs a look at where the snippet comes from.

### Optional

9. **Conversation replaces the whole window** (second comparison, point 1). Still the largest
   difference: Gmail keeps the sidebar, Compose and search, and shows the toolbar left-aligned
   at the top of the card with "6 von 4.238". The app moves everything into the title bar,
   right-aligned, with no counter.
10. **Compose is a separate 800×600 window** titled "Neue E-Mail". Gmail docks a 580px panel
    at the bottom right of the main window with a tinted "Neue Nachricht" header (backlog:
    the popout composer has no in-window header).
11. **Compose fields.** Gmail: "An" with "Cc Bcc", then "Betreff"; formatting sits behind an
    "Aa" button in the footer. The app adds a "Von:" row, "Antwort an", writes
    "Blindkopie (BCC)" in full and always shows the formatting bar under the subject.
    Shortening the label to "BCC" is the cheap part.
12. **Spam notice.** Gmail: a grey centered line under the list toolbar with a link "Alle
    Spam-Nachrichten jetzt löschen". The app: a beige bar above the toolbar, "62 Konversationen
    im Spam" and a "Spam jetzt leeren" button. Theme can recolor it.
13. **Sent rows with attachments** are two lines in Gmail (file chips under the subject); the
    app shows a paperclip. Gmail also drops "AW:"/"Re:" from the subject (second comparison,
    point 9).
14. **Message header.** Gmail: sender logo, name plus address, "an mich ▾",
    "Di., 8. Dez., 16:13 (vor 17 Stunden)", star and emoji. The app: initial, name,
    "An: Sie (address)", "Di., 16:13", reply and more.
15. **Compose button says "Verfassen"** and sits in the title bar next to the window buttons.
    Gmail says "Schreiben" and puts it at the top of the sidebar. The word is a one-line change
    in `app/lang/de.json`.
16. **List bar.** Gmail has a "more" (⋮) button after refresh and "1–50 von 4.238" with paging.
    The app shows "4.238 Konversationen" (paging left out on purpose, section 3).

### Keep

- **Dates.** Gmail shows "8. Dez." for yesterday; the app shows "Di., 21:19" for the last week.
  The app's form says more.
- **Nav rail and account sections in the sidebar.** Mail, calendar, contacts and Views at the
  left, "Alle Konten" and one label section per account. Gmail has one account and its apps
  panel at the right; this is the multi-account equivalent.
- **Reply and Forward** now sit at the bottom of the conversation in both ("Eine Antwort
  schreiben…" against "Antworten"; Gmail adds an emoji button).
- **Search chips** ("Beliebiger Zeitraum", "Mit Anhang", "An") under the search field in
  Gmail's folders have no counterpart; the search field's own filter menu covers it.
- **Row geometry, colors, checkbox, star, Send pill, sidebar pill**: match closely.

### Open question

- The draft "update_okna2000_7195.zip" is dated "8. Juni" in Gmail and "Di., 18:16" in the
  app. Check whether the app shows the time it last synced the draft instead of the draft's
  own date (`latestDraftDate` in `thread-list-columns.tsx`).

## Order of work

1. Measure the open conversation and the composer in Gmail (read-only, Sent folder).
2. Build `ui-gmail` (section 1) and pick it in Preferences > Appearance.
3. Code changes 3 and 4 (small, contained in quick actions).
4. Code changes 1 and 2 (select-all and list toolbar).
5. Decide on category tabs.
