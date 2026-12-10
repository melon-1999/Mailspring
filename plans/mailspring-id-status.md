# Mailspring ID features: status

Where each feature that used to need a Mailspring ID stands in this fork: what works now and
how it was built, what was skipped, and what is still missing. Background on each feature is in
[features-without-mailspring-id.md](features-without-mailspring-id.md). Last updated
2026-12-09.

## Overview

| Feature | Status | Runs on |
|---|---|---|
| Send later | Done | This computer |
| Snooze | Done | This computer |
| Reply reminders | Done | This computer |
| Grammar check | Done | LanguageTool, public or own server |
| Translation | Done | DeepL with an own API key |
| Contact profile | Done, with less data | The user's own address books |
| Signature picture | Done | This computer; picture embedded in each mail |
| Views AI builder | Skipped | — |
| Views sharing | Skipped | — |
| Open tracking | Missing | Needs an own public server |
| Link tracking | Missing | Needs an own public server |
| Activity | Missing | Follows tracking |
| Thread sharing | Missing | Needs an own public server |
| Metadata sync between computers | Missing | Needs an own server |

## Done

### Send later

- **What was needed.** Nothing in the feature itself: it worked without an ID from the start.
  The plugin has no gate, and the sync engine's expiration worker runs without an identity.
- **What was built.** A scheduled draft was not visible anywhere, so the Drafts view got a bar
  above the rows that lists scheduled drafts and drafts without a conversation
  (`thread-list/lib/drafts-bar.tsx`). "Unschedule Send" asks first with a native dialog.
- **Commits.** `f867c0d34`, `5ceb300b3`.
- **Tested.** A mail scheduled for a few minutes ahead was sent on time. The bar and the dialog
  were checked in list view, both reading pane layouts and the dark theme.

### Snooze and reply reminders

- **What was needed.** Only the plugin gate: `"isIdentityRequired": true` removed from
  `thread-snooze/package.json` and `send-reminders/package.json`. The usage quota does not
  block anything without an identity.
- **Commit.** `238878614`.
- **Tested.** A read mail snoozed for two minutes left the inbox and came back on time, unread
  and at the top. A reminder set from the thread toolbar on a sent mail expired after two
  minutes and moved the thread to the top with the reminder header.
- **Not tested.** The reminder button in the composer, since that sends a mail.
- **Limits.** A mail returns only while Mailspring runs, or at the next start. The times are
  known only to this computer.

### Grammar check

- **What was built.** The request goes straight to a LanguageTool server instead of
  Mailspring's proxy: `checkGrammar` in `app/src/language-services.ts` posts to `/v2/check`.
  The server is the setting `core.composing.grammarCheckServer` in Preferences > Mail >
  Composing; empty means the public `https://api.languagetool.org`. The identity checks in
  `grammar-check-store.ts` are gone.
- **Why from Node.** Requests go out with Node's `http`/`https`, not the page's `fetch`: a
  self-hosted LanguageTool sends no CORS headers.
- **Commit.** `fe696b3e3`.
- **Tested.** The request and the answer against the public server, including disabled rules.
- **Not tested.** The underlines in the composer. Typing into the editor was not possible from
  the test tooling.
- **Limits.** The public server allows 20 requests a minute and reads the draft text. An own
  server (Java or Docker, port 8081) keeps the text on this computer. The switch "Check
  messages for grammar" is off by default.

### Translation

- **What was built.** Translation calls DeepL with the user's own API key: `translateTexts` in
  `app/src/language-services.ts` posts the mail's text blocks to `/v2/translate`, 50 texts per
  request. The key is entered in Preferences > Mail > Composing and stored in the system
  keychain through `KeyManager`; config only records that a key exists
  (`core.translation.deeplHasKey`). Keys ending in `:fx` go to `api-free.deepl.com`, others to
  `api.deepl.com`. The plugin gate, the quota and the paid-plan check for "Always translate"
  are removed.
- **Without a key.** Translate opens a dialog with a button that leads to the preferences.
- **Commit.** `fe696b3e3`.
- **Tested.** The dialog and the way to the preferences in the app. A wrong key is rejected
  when saving, checked against DeepL with an invalid key.
- **Limits.** DeepL knows about 30 languages, fewer than the list in
  `translation/lib/service.ts`; for the others DeepL answers with an error. The free plan
  allows 500,000 characters a month. Translated mail is sent to DeepL.

### Contact profile

- **What was built.** The card in the message sidebar reads the sender's details from the
  user's own address books instead of Mailspring's people-data service.
  `participant-profile-data-source.ts` looks the email up among contacts whose `source` is not
  `mail` and reads them with the contacts plugin's `ContactInfoMapping`. It shows photo, name,
  email, company, title, phone numbers, address, websites and notes, plus recent conversations.
  The gate and the "Mailspring Pro" prompt are removed.
- **What was dropped.** Company data, social links and biographies. There is no free source
  for them.
- **Commit.** `e90fac907`.
- **Tested.** The card and recent conversations show in the app.
- **Not tested.** The address book fields: the test accounts have no address book contacts.
- **Limits.** The photo component still asks Gravatar for a picture by a hash of the email.

### Signature picture

- **What was needed.** Gravatar, the company logo and an image URL already worked without an
  ID. Only Upload Image needed somewhere to keep the picture.
- **What was built.** Without an identity the scaled picture is stored in the config folder
  (`signature-images/`, `app/src/signature-images.ts`) and the signature points at it with a
  `file:` URL. When a draft is sent, `DraftStore` attaches each such picture inline and points
  the `<img>` at the attachment (`cid:`). With an identity the picture is still uploaded to
  Mailspring.
- **Safety.** Only files in that folder are attached. Quoted mail can hold any `file:` URL, and
  attaching what it names would send the user's files away.
- **Commit.** `e90fac907`.
- **Tested.** Attaching and rewriting, by `app/spec/signature-images-spec.ts`.
- **Not tested.** Choosing a file in the preferences and sending a mail with the picture.
- **Limits.** The picture travels in every mail, so some mail programs show a paperclip. After
  Undo Send the editor shows the picture as missing, though it is still sent
  ([backlog.md](backlog.md)).

## Skipped

Decided on 2026-12-09: Views are left out for now.

### Views AI builder

- **Why it is not trivial.** The model and the prompt logic run behind Mailspring's server
  (`/api/views/agent/sessions`). The server side of the agent would have to be rebuilt in the
  app against the app's own AI service (`core.ai.*`: local model or OpenRouter) or another
  model API. It is the largest job on this list.
- **What still works.** The starter views.

### Views sharing

- **What it would need.** An own server for `/api/views/share`, or export and import of a view
  as a file, which needs no server.

## Missing

All of these need a server that the recipient's mail program or browser can reach from the
internet. None can run on this computer alone. Nothing is decided yet about where such a server
would run; that is the first open question.

### Open tracking and link tracking

- **What the server must do.** One route returns a 1x1 image and records the request; one
  route redirects a link and records the click.
- **What the app needs.** The address is the `serverUrl` in the plugins. The counts come back
  today through the sync engine's metadata sync from Mailspring's server, so without it the app
  has to fetch them from the own server itself.
- **Suggested first.** One small server covers both, and Activity then works by itself.

### Activity

- **What it needs.** Nothing of its own. It only shows the tracking data.

### Thread sharing

- **What the server must do.** Host the HTML page of a conversation under a public link.

### Metadata sync between computers

- **What it does.** Snooze times, reminders and tracking results appear on every computer.
- **What it needs.** A server that implements the `/metadata` routes and the delta stream the
  sync engine expects. The routes are only visible in the sync engine source. Worth it only
  when Mailspring is used on more than one computer.

## Tests

All five features were seen working end to end on 2026-12-09, in the dev app with the
`albertfloh1999@gmail.com` account:

- **Grammar underlines in the composer.** A faulty English sentence gets underlines after the
  typing pause. The test found that the last characters typed before a pause were never
  checked; `grammar-check-plugins.tsx` now diffs the document again when the debounce timer
  fires.
- **Translation with a DeepL key.** A Turkish mail was translated to German from the banner,
  and "Show original" brought the Turkish text back with the offer to translate again
  (2026-12-10). In the composer, the translate button turned a German draft into English; the
  saved draft holds the English text.
- **Address book fields in the contact card.** A Google contact with company, title and phone
  shows all three and its picture. Contacts are fetched when the app starts, so a new contact
  appears after a relaunch.
- **Signature picture.** Uploaded in the preferences, shown in the draft, and received as an
  inline attachment (`cid:`). The test found that the composer's sanitizer removed the `file:`
  URL, so the picture never reached the mail; `SanitizeTransformer.runSync` now takes a
  `keepImageURL` exception that the composer sets for signature pictures.
- **Signature picture after Undo Send, and its cleanup** (2026-12-10). A mail whose send was
  cancelled came back as a draft that holds the picture as an inline attachment, and the
  composer showed the picture. Deleting the signature in the preferences removed the file
  from `signature-images/`.
- **Reminder button in the composer.** A mail sent with a reminder in two minutes came back to
  the top of the inbox, unread, at that time.
