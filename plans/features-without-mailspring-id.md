# Features that need a Mailspring ID

This fork runs without a Mailspring ID. This file lists every feature that depends on one, what
it does, how it works in the code, and how it could work here: locally, with a third-party
service, or with an own server.

Statements marked **(code)** were read in this repository. Statements marked **(binary)** come
from text strings inside the prebuilt sync engine `app/mailsync`; its source is the `mailsync`
submodule, which is not checked out here. Statements marked **(tested)** were tried in the dev
app without a Mailspring ID on 2026-12-09; everything else is untested.

## How the ID is used

A Mailspring ID is an account on `https://id.getmailspring.com`. The app uses it in four ways:

1. **Plugin gate.** `PackageManager` skips every plugin whose `package.json` sets
   `isIdentityRequired: true` when there is no identity (`app/src/package-manager.ts`). Four
   plugins set it: `open-tracking`, `link-tracking`, `activity`, `thread-sharing`.
2. **Usage quota.** `FeatureUsageStore` (`app/src/flux/stores/feature-usage-store.tsx`) reads a
   per-feature quota from the identity and shows the upgrade dialog when it is used up. Without an
   identity it returns `EMPTY_FEATURE_USAGE` with `quota: 0`, and `isUsable()` treats a missing
   quota as allowed. So the quota does not block anything here; only the plugin gate and explicit
   `IdentityStore.identity()` checks do. **(code)**
3. **API calls.** `MailspringAPIRequest.makeRequest` (`app/src/flux/mailspring-api-request.ts`)
   sends requests to the identity server with the identity token as HTTP Basic auth. The server
   address comes from `rootURLForServer('identity')`: `http://localhost:5101` when the config key
   `env` is `development`, otherwise the Mailspring hosts. An own server only needs this one
   function to return its address.
4. **Metadata sync.** Plugins store small JSON values on threads and messages ("plugin
   metadata") with `SyncbackMetadataTask`. The sync engine saves them in the local table
   `ModelPluginMetadata` and uploads them to `IDENTITY_SERVER/metadata/...`, so other computers
   and the Mailspring servers can read and change them. A second worker in the sync engine
   watches the `expiration` column and emits a `metadata-expiration` change when a time is
   reached. **(binary)** The engine logs "Skipped metadata sync, not logged in." and "Metadata
   sync disabled, not logged in.", which suggests that without an identity it keeps metadata
   locally and only skips the upload and the download stream. The expiration worker runs
   without an identity: a draft scheduled with send later went out on time. **(tested)**

## Overview

| Feature | Needs a server? | Way to make it work here |
|---|---|---|
| Snooze | No | Works as it is |
| Reply reminders | No | Works as it is |
| Send later | No | Works as it is |
| Signature photo | No | Works: an uploaded picture is embedded in each mail |
| Translation | DeepL | Works with an own DeepL API key |
| Grammar check | A LanguageTool server | Works with the public server or an own one |
| Contact profile | No | Works with the user's own address books |
| Views AI builder | An AI model | The app's own AI service |
| Open tracking | Yes, public | Own server |
| Link tracking | Yes, public | Own server |
| Activity | Yes (uses tracking data) | Follows tracking |
| Thread sharing | Yes, public | Own server |
| Views sharing | Yes, public | Own server |
| Metadata sync between computers | Yes | Own server |

## Group 1: local features behind a gate

These three use only plugin metadata with an expiration time. The app itself does the work when
the time is reached; the Mailspring server only syncs the times to other computers.

### Snooze (`thread-snooze`)

- **What it does.** Moves a conversation out of the inbox until a chosen time, then brings it
  back as unread.
- **How it works.** `snooze-store.ts` moves the threads to the folder or label
  `Mailspring/Snoozed` (`ChangeFolderTask` / `ChangeLabelsTask` in `snooze-utils.ts`) and saves
  `{ expiration: snoozeDate }` as metadata. When the sync engine emits `metadata-expiration` for
  a thread, the store moves it back to the inbox, marks it unread and clears the expiration.
  **(code)**
- **Why it needs the ID.** It does not: the plugin has no gate. Only the upload of the time to
  other computers needs the ID.
- **How to do it here.** Nothing to do. A read mail snoozed for two minutes left the inbox and
  came back on time, unread and at the top. **(tested)**
- **Limits.** The mail returns only while Mailspring runs, or at the next start. The time is
  known only to this computer. Gmail web shows the mail under the label `Mailspring/Snoozed`;
  Gmail's own snooze is not reachable over IMAP.

### Reply reminders (`send-reminders`)

- **What it does.** Reminds you when nobody has answered a sent mail by a chosen time.
- **How it works.** The composer button or the thread toolbar saves
  `{ expiration, sentHeaderMessageId }` on the thread. `send-reminders-store.ts` clears the
  reminder when a reply arrives. On `metadata-expiration` with no reply it sets
  `shouldNotify: true`, which puts the thread back at the top with a reminder header. **(code)**
- **Why it needs the ID.** It does not: the plugin has no gate. Only the upload needs the ID.
- **How to do it here.** Nothing to do. A reminder set from the thread toolbar on a sent mail
  expired after two minutes: the thread moved to the top of the inbox, unread, with the
  reminder header. **(tested)** The composer button was not tested, since that sends a mail.
- **Limits.** Same as snooze.

### Send later (`send-later`)

- **What it does.** Sends a draft at a chosen time.
- **How it works.** The button saves `{ expiration: sendLaterDate }` on the draft. On
  `metadata-expiration`, `send-later/lib/main.ts` clears the metadata and sends the draft with
  the normal send action. The app sends, not a server. **(code)**
- **Why it needs the ID.** It does not. The plugin does not set `isIdentityRequired`, and the
  quota check passes without an identity.
- **Status.** Works: a mail scheduled four minutes ahead was sent on time. **(tested)** A
  scheduled draft shows above the rows of the Drafts view with its time and "Unschedule Send"
  (`thread-list/lib/drafts-bar.tsx`); the plugin's own status component is registered for the
  role `DraftList:DraftStatus`, which no list renders any more.
- **Limits.** The mail goes out only while Mailspring runs. If the computer sleeps or the app is
  closed at that time, it is sent at the next start.

## Group 2: features that call a service through Mailspring

Mailspring's server is a paid proxy in front of someone else's service. The feature can work
with a direct call and an own key, or with the AI service this app already has.

The app has its own AI service (`app/src/browser/local-ai-service.ts`, settings under
`core.ai.*`): a local model (Apple Intelligence or a bundled Qwen model) or OpenRouter with the
user's own key, stored in the system keychain. Translation and grammar check do not use it:
they call DeepL and LanguageTool directly.

### Translation (`translation`)

- **What it does.** Offers to translate a received mail into your language, and translates a
  draft before sending.
- **How it works.** `translation/lib/service.ts` collects the text nodes of the mail and sends
  them to DeepL (`translateTexts` in `app/src/language-services.ts`, `/v2/translate`, 50 texts
  per request). The key is the user's own, entered in Preferences > Mail and stored in the
  system keychain; keys ending in `:fx` go to the free host. Language detection is local.
  **(code)**
- **Why it needs the ID.** It does not: no gate, no quota, and automatic translation is no
  longer a paid feature.
- **State.** Without a key, Translate opens a dialog that leads to the preferences
  **(tested)**. A rejected key is reported when saving **(tested against DeepL with an invalid
  key)**. Translating with a valid key is **not tested**: no key was available.
- **Limits.** DeepL knows about 30 languages, fewer than the list in `service.ts`; for the
  others DeepL answers with an error. The free plan allows 500,000 characters a month.

### Grammar check (`composer-grammar-check`)

- **What it does.** Underlines grammar and style errors in the composer and offers corrections.
- **How it works.** `grammar-check-service.ts` sends each changed paragraph to a LanguageTool
  server (`checkGrammar` in `app/src/language-services.ts`, `/v2/check`). The server is
  `core.composing.grammarCheckServer`, set in Preferences > Mail; empty means the public
  `https://api.languagetool.org`. **(code)**
- **Why it needs the ID.** It does not.
- **State.** The request and the answer are **tested** against the public server. The
  underlines in the composer are **not tested**: typing into the editor was not possible from
  the test tooling.
- **Limits.** The public server allows 20 requests a minute and reads the draft text. An own
  server (Java or Docker, port 8081) keeps the text on this computer.

### Contact profile (`participant-profile`)

- **What it does.** Shows the sender in the right sidebar: photo, name, email, and the
  company, title, phone numbers, address, websites and notes from the user's own address
  books, plus recent conversations with that person.
- **How it works.** `participant-profile-data-source.ts` looks the email up among the contacts
  that come from an address book (`source` other than `mail`) and reads their details with the
  contacts plugin's `ContactInfoMapping`. Nothing is fetched from a server. Company data,
  social links and biographies from Mailspring's people-data service are gone; there is no
  free source for them. **(code)**
- **Why it needs the ID.** It does not.
- **State.** Card and recent conversations show without an ID **(tested)**. The address book
  fields are **not tested**: the test accounts have no address book contacts.
- **Limits.** The photo component still asks Gravatar for a picture by a hash of the email.

### Views AI builder (`views/lib/agent`)

- **What it does.** Builds a custom view from a description and example mails.
- **How it works.** `agent/client.ts` opens a session at `/api/views/agent/sessions` and reads
  an event stream; the model runs behind Mailspring's server, with a usage quota. Without an
  identity it stops with "Sign in with a Mailspring ID to build Views." **(code)**
- **Why it needs the ID.** The API call; the server holds the prompt logic and the model.
- **How to do it here.** The largest job in this file: the server side of the agent has to be
  rebuilt in the app against the app's AI service or another model API. The starter views work
  without it.

### Signature photo (`composer-signature`)

- **What it does.** Puts a profile picture in the signature.
- **How it works.** Gravatar, the company logo and an image URL need no upload. For Upload
  Image, `signature-photo-picker.tsx` stores the scaled picture in the config folder
  (`signature-images/`, `app/src/signature-images.ts`) and the signature points at it with a
  `file:` URL. When a draft is sent, `DraftStore` attaches each such picture inline and points
  the `<img>` at the attachment (`cid:`). Only files in that folder are attached, since quoted
  mail can hold any `file:` URL. With an ID the picture is still uploaded to Mailspring.
  **(code)**
- **Why it needs the ID.** It does not.
- **State.** Attaching and rewriting are covered by `app/spec/signature-images-spec.ts`
  **(tested)**. Choosing a file in the preferences and sending a mail with it are **not
  tested**: the file dialog and sending were out of reach of the test tooling.
- **Limits.** The picture travels in every mail, so some mail programs show a paperclip. It is
  known only to this computer. A draft reopened after Undo Send shows the picture as missing in
  the editor, though it is still sent.

## Group 3: features that need a public server

The recipient's mail program or browser has to reach something on the internet. This cannot be
local. An own server can do it.

### Open tracking (`open-tracking`)

- **What it does.** Shows whether and when a recipient opened your mail.
- **How it works.** On send, `open-tracking-composer-extension.ts` adds an invisible image that
  points at `https://link.getmailspring.com` with the message id. When the recipient's mail
  program loads the image, the server writes the open into the message's metadata
  (`open_count`, `open_data`), and metadata sync brings it to the app. **(code)**
- **How to do it here.** An own server with one route that returns a 1x1 image and records the
  request, plus a way to get the count back into the app. The address is the `serverUrl` field
  in the plugin's `package.json`.
- **Limits.** Many mail programs block or preload images (Apple Mail privacy protection, Gmail
  image proxy), so the numbers are unreliable. In the EU, tracking opens without consent is a
  privacy risk.

### Link tracking (`link-tracking`)

- **What it does.** Shows which links in your mail were clicked.
- **How it works.** On send, `link-tracking-composer-extension.ts` replaces every link with
  `https://link.getmailspring.com/link/<message id>/<n>?redirect=<target>`. The server records
  the click, redirects to the target, and writes the click into the metadata. **(code)**
- **How to do it here.** An own server with a redirect route. Same return path as open tracking.
- **Limits.** If the server is ever offline, every link in every sent mail is broken. Links
  through an unknown domain can also push mails into spam.

### Activity (`activity`)

- **What it does.** A feed and a dashboard of opens and clicks.
- **How it works.** Reads the open and link metadata of sent messages from the local database
  (`activity-data-source.ts`). Its share button publishes the dashboard with `postStaticPage`.
  **(code)**
- **How to do it here.** Works as soon as tracking data arrives; needs nothing of its own
  except the gate removed.

### Thread sharing (`thread-sharing`)

- **What it does.** Creates a public web link to a conversation.
- **How it works.** `thread-sharing/lib/main.tsx` uploads the thread as JSON and every
  attachment with `postStaticAsset`; the page is served at
  `https://shared.getmailspring.com/thread/<identity id>/<key>`. **(code)**
- **How to do it here.** An own server that stores the files and renders the page. A local
  alternative without a server: export the conversation as a PDF or HTML file.

### Views sharing (`views/lib/sharing`)

- **What it does.** Publishes a view so others can install it.
- **How it works.** `sharing/client.ts` posts the view bundle to `/api/views/share` and reads
  shares from `/api/views/shared/<id>`. **(code)**
- **How to do it here.** An own server, or export and import a view as a file.

### Metadata sync between computers

- **What it does.** Snooze times, reminders and tracking results appear on every computer
  signed in with the same ID.
- **How to do it here.** An own server that implements the `/metadata` routes and the delta
  stream the sync engine expects. The routes are only visible in the sync engine source.

## What an own server would need

- A public host with HTTPS and a domain.
- The routes the app calls: `/api/me` (identity with `featureUsage`), `/metadata/...` and its
  delta stream, the tracking image and `/link/...`, `/api/save-public-asset`,
  `/api/share-static-page`, and the page that shows a shared thread.
- A change in `rootURLForServer` and in the two tracking plugins' `serverUrl`.
- A local identity object, so the sync engine and `makeRequest` have a token to send.

The Mailspring server is not part of this repository. Check out the `mailsync` submodule to
read the exact metadata protocol before building one.

## Suggested order

1. Decide whether tracking and sharing are worth an own server.
