# Features without a Mailspring ID

Several features need a Mailspring ID, which this fork does not use. Some are hidden entirely:
`PackageManager` skips every plugin whose `package.json` sets `isIdentityRequired: true`
(`app/src/package-manager.ts`). Others load but stop at `FeatureUsageStore.markUsedOrUpgrade`
or at a call to the Mailspring API. This file lists them and which could work locally.

## Comparison

| Feature | With ID | Without ID today | Possible without ID? |
|---|---|---|---|
| Snooze (`thread-snooze`) | Thread leaves the inbox until a chosen time | Plugin not loaded | Yes, locally; see below |
| Send later (`send-later`) | Send a draft at a chosen time | Button shown, `markUsedOrUpgrade('send-later')` blocks | Unclear: depends on whether Mailspring-Sync or the Mailspring server sends it |
| Reply reminders (`send-reminders`) | Reminder when nobody answers | Plugin not loaded | Probably, locally like snooze |
| Translation (`translation`) | Translate messages and drafts | Plugin not loaded | Only with another translation API and the user's own key; Mailspring proxies Yandex |
| Open tracking (`open-tracking`) | See when a recipient opened the mail | Plugin not loaded | No: needs a server that serves the tracking pixel |
| Link tracking (`link-tracking`) | See which links were clicked | Plugin not loaded | No: needs a redirect server |
| Activity (`activity`) | Feed of opens and clicks | Plugin not loaded | No: built on the two tracking features |
| Thread sharing (`thread-sharing`) | Public web link to a conversation | Plugin not loaded | No: needs hosting |
| Contact profile (`participant-profile`) | Company, title and social links for a sender | Plugin not loaded | No: data comes from the Mailspring API |
| Grammar check (`composer-grammar-check`) | Checks text in the composer | Off (`IdentityStore.identity()` is null) | Only with an own service, e.g. a self-hosted LanguageTool |
| Views agent (`views/lib/agent`) | AI builds custom views | Error "Sign in with a Mailspring ID to build Views." | No: runs through the Mailspring API |
| Signature photo (`composer-signature`) | Uploaded and hosted image | Upload disabled | Yes, by entering an image URL |
| Plugin metadata sync | Snooze times, reminders etc. on every computer | Not available | No: metadata stays on this computer |

Works without an ID: mail, calendar, contacts, search, labels and folders, templates,
signatures, unsubscribe, mail rules, themes, keyboard shortcuts and UI translations.

## Candidates

### Snooze

1. Remove `isIdentityRequired` from `app/internal_packages/thread-snooze/package.json`.
2. Skip `FeatureUsageStore.markUsedOrUpgrade('snooze')` in `snooze-store.ts` when there is no
   identity.
3. Test in the dev app with an already-read mail snoozed for a few minutes: the thread moves to
   `Mailspring/Snoozed`, the sync engine emits `metadata-expiration` and the store moves it back.

Open question: `SyncbackMetadataTask` saves the expiration locally and then uploads it to the
Mailspring server. Mailspring-Sync is only present as a binary here, so it is unknown whether a
missing identity skips only the upload or fails the whole task.

Limits compared with Gmail: a snoozed mail returns only while Mailspring runs (otherwise at the
next start), the time is known only to this computer, and Gmail web shows the mail only under the
label `Mailspring/Snoozed`. Gmail's own snooze is not reachable over IMAP.

The sync engine creates `Mailspring/Snoozed` on first sync, and with it the parent label
`Mailspring`. The sidebar hides the `snoozed` role and expects the plugin's "Snoozed" entry, so
without the plugin only the empty parent label shows.

### Reply reminders

Same approach as snooze: remove the identity requirement, skip the usage check, and test whether
the metadata expiration fires locally.

### Send later

First find out who sends: if the sync engine sends when the metadata expires, it can work like
snooze; if the Mailspring server sends, it cannot work without an ID.
