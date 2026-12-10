import { localized as L } from 'mailspring-exports';
import { PRODUCT_NAME } from '../../../src/product-name';

export type HelpBlock =
  | string
  | { heading: string }
  | { steps: string[] }
  | { points: string[] }
  | { terms: [string, string][] };

export interface HelpTopic {
  id: string;
  title: string;
  blocks: HelpBlock[];
}

// Names of buttons, menus and settings are looked up through `localized`, so the help always
// quotes them the way the interface shows them.
const path = (...labels: string[]) => labels.map((label) => L(label)).join(' > ');
const quoted = (label: string) => `"${L(label).replace(/[:\s]+$/, '')}"`;

function english(dataFolder: string): HelpTopic[] {
  const N = PRODUCT_NAME;
  return [
    {
      id: 'start',
      title: 'Getting started',
      blocks: [
        `${N} is a mail program for your computer. It works with Gmail, Microsoft accounts and any mail server that speaks IMAP and SMTP. Your mail is kept on this computer and stays in step with the server.`,
        { heading: 'Add a mail account' },
        {
          steps: [
            `Open ${L('Preferences')}: the gear at the bottom left, or Cmd+, on a Mac and Ctrl+, elsewhere.`,
            `Choose ${quoted('Add Account')} at the end of the list on the left.`,
            'Pick your provider. Gmail and Microsoft open their own sign-in page in your browser; other providers ask for your address and password.',
            `Wait for the first sync. Large mailboxes take a while; you can read mail as it arrives.`,
          ],
        },
        'If a provider rejects your normal password, it usually wants an app password. You create one in the security settings of your mail account.',
        { heading: 'Finding your way around' },
        {
          points: [
            `The bar on the far left switches between mail, ${L('Calendar')}, ${L('Contacts')} and ${L('Views')}.`,
            'Next to it are your folders and labels, then the list of conversations, then the open conversation.',
            `${quoted('Compose')} at the top left starts a new message.`,
          ],
        },
      ],
    },
    {
      id: 'reading',
      title: 'Reading and organizing mail',
      blocks: [
        'Click a conversation to read it. The buttons above it archive, delete, move or label the conversation, mark it unread or star it. Select several conversations with the checkboxes to act on all of them at once.',
        { heading: 'Inbox tabs' },
        `The inbox can be split into the tabs ${L('Primary')}, ${L('Promotions')}, ${L('Social')} and ${L('Updates')}. Turn this on or off under ${path('Preferences', 'Mail')} with ${quoted('Sort the inbox into Primary, Promotions, Social and Updates tabs')}.`,
        { heading: 'Snooze' },
        `${quoted('Snooze')} takes a conversation out of the inbox and brings it back at the time you choose. Snoozed mail waits under ${quoted('Snoozed')}. It only returns while ${N} is running; if the app was closed at that time, it returns at the next start.`,
        { heading: 'Pictures in mail' },
        `Senders can see when you load the pictures in their mail. ${quoted('Automatically load images in viewed messages')} under ${path('Preferences', 'Mail')} decides whether that happens without asking.`,
        { heading: 'Rules' },
        `Under ${path('Preferences', 'Mail Rules')} you set up rules that file, label or mark new mail as it arrives.`,
      ],
    },
    {
      id: 'search',
      title: 'Searching',
      blocks: [
        'Type into the search field above the list. Plain words search all of your mail. These words narrow a search down:',
        {
          terms: [
            ['from:', 'the sender, for example from:anna@example.com'],
            ['to:', 'a recipient'],
            ['subject:', 'words in the subject'],
            ['in:', 'a folder or label, for example in:sent'],
            ['is:', 'unread or starred'],
            ['has:', 'attachment'],
            ['before:  after:', 'mail received before or after a date'],
          ],
        },
        'Combine parts with AND and OR, and put several words in quotation marks to find them as a phrase: from:anna AND subject:"travel plans".',
      ],
    },
    {
      id: 'writing',
      title: 'Writing and sending',
      blocks: [
        `${quoted('Compose')} opens a new message. Replies are written right below the conversation.`,
        { heading: 'Undo send' },
        `After you press ${quoted('Send')}, a notice at the bottom of the main window offers ${quoted('Undo')} for a few seconds. Undo stops the mail and opens the draft again. Set the length of that window under ${path('Preferences', 'Mail')} with ${quoted('After sending, enable undo for')}.`,
        { heading: 'Send later' },
        `${quoted('Send Later')} in the composer sends a message at a time you pick. Until then it waits in ${quoted('Drafts')}, where ${quoted('Unschedule Send')} takes it back. The computer must be on and ${N} running at that time.`,
        { heading: 'Reminders' },
        `${quoted('Set Reminder')} brings a sent conversation back to the top of your inbox if nobody has answered by the time you chose.`,
        { heading: 'Signatures and templates' },
        `Create signatures under ${path('Preferences', 'Signatures')} and choose one per account. A picture you add is stored on this computer and travels inside each mail. Texts you write again and again belong under ${path('Preferences', 'Templates')}; insert them from the composer.`,
        { heading: 'Spelling and grammar' },
        `${quoted('Check messages for spelling')} works on this computer. ${quoted('Check messages for grammar')} sends the text of your draft to a LanguageTool server: the public one, or your own if you enter its address under ${quoted('Grammar check server')}.`,
      ],
    },
    {
      id: 'translate',
      title: 'Translating mail',
      blocks: [
        `${N} translates with DeepL and your own DeepL key. A free key from deepl.com is enough for normal use.`,
        {
          steps: [
            'Create an API key in your account on deepl.com.',
            `Enter it under ${path('Preferences', 'Mail')}, in the row ${quoted('Translation (DeepL API key)')}.`,
            `Open a mail in another language and choose ${quoted('Translate')} in the bar above it. ${quoted('Show Original')} switches back.`,
          ],
        },
        'In the composer the same button translates what you have written before you send it. Mail you translate is sent to DeepL.',
      ],
    },
    {
      id: 'calendar',
      title: 'Calendar and contacts',
      blocks: [
        `${L('Calendar')} shows the calendars of your accounts and lets you create and change events. Invitations in mail show the event and let you answer right there.`,
        `${L('Contacts')} lists the address books of your accounts and the people you have written to. The card beside an open conversation shows what your address books know about the sender.`,
      ],
    },
    {
      id: 'ai',
      title: 'AI and connections to assistants',
      blocks: [
        `AI is off until you turn it on under ${path('Preferences', 'AI')}. It can summarize mail and pull out details.`,
        {
          points: [
            'On this computer: Apple Intelligence on Macs that have it, or a small model the app downloads. Your mail is not sent anywhere.',
            'Through OpenRouter with your own key: faster and more capable, but the text of the mail goes to OpenRouter and the provider of the model you choose.',
          ],
        },
        { heading: 'MCP server' },
        `Under ${path('Preferences', 'MCP Server')} you can let an assistant such as Claude Desktop read and search your mail through a connection on this computer. It is off by default, and you choose which accounts it may see.`,
      ],
    },
    {
      id: 'shortcuts',
      title: 'Keyboard shortcuts and appearance',
      blocks: [
        `${path('Preferences', 'Shortcuts')} lists every shortcut and lets you change it. You can also pick a ready-made set that matches Gmail, Outlook or Apple Mail.`,
        `${path('Preferences', 'Appearance')} sets the layout of the mail view, light or dark colors and the size of the interface. ${quoted('Change Theme')} in the gear menu shows all installed themes.`,
      ],
    },
    {
      id: 'updates',
      title: 'Updates',
      blocks: [
        `${N} looks for a new version when it starts and every half hour after that. When there is one, a notice in the window offers ${quoted('Download Now')}. Open the downloaded file and replace the old app with the new one; your mail and settings stay.`,
        `${quoted('Check for Updates')} in the application menu looks right away. ${quoted('Automatically check for updates')} under ${path('Preferences', 'General')} turns the automatic check off.`,
      ],
    },
    {
      id: 'privacy',
      title: 'Your data and privacy',
      blocks: [
        `There is no ${N} account and no ${N} server. Mail, settings and account passwords stay on this computer; passwords are encrypted with a key in the system keychain.`,
        `Everything is stored in this folder: ${dataFolder}`,
        { heading: 'What the app connects to' },
        {
          points: [
            'Your mail providers, to fetch and send mail, calendars and contacts.',
            'GitHub, to look for a new version.',
            'Gravatar, to show a picture for a sender. Only a fingerprint of the address is sent.',
            'Web addresses inside a mail, when its pictures are loaded.',
            'DeepL, LanguageTool and OpenRouter, only when you use translation, grammar check or AI through OpenRouter.',
          ],
        },
      ],
    },
    {
      id: 'problems',
      title: 'Solving problems',
      blocks: [
        { heading: 'An account stopped syncing' },
        `A notice above the mail list names the account. ${quoted('Reconnect')} signs it in again; this is needed after you change the password or the provider withdraws access. ${quoted('Check Again')} retries after a network problem.`,
        { heading: 'Mail is missing or looks wrong' },
        `Under ${path('Preferences', 'General')}, in the group ${quoted('Local Data')}, ${quoted('Cache')} can be reset. ${N} then loads all mail from the server again. Nothing on the server is deleted.`,
        { heading: 'Starting over' },
        `${quoted('Accounts and Settings')} in the same group removes every account and setting from this computer. Mail on the server is not touched; drafts and settings saved only here are lost.`,
        { heading: 'The window is stuck' },
        `${path('Developer', 'Reload')} in the menu bar loads the window again without closing the app.`,
        { heading: 'Looking closer' },
        `${quoted('Enable verbose IMAP / SMTP logging')} under ${path('Preferences', 'General')} writes everything the app exchanges with your mail servers into log files in the data folder. Turn it off again afterwards: the logs grow quickly and contain your mail.`,
      ],
    },
  ];
}

function german(dataFolder: string): HelpTopic[] {
  const N = PRODUCT_NAME;
  return [
    {
      id: 'start',
      title: 'Erste Schritte',
      blocks: [
        `${N} ist ein E-Mail-Programm für Ihren Computer. Es arbeitet mit Gmail, Microsoft-Konten und jedem Mailserver, der IMAP und SMTP spricht. Ihre Mails liegen auf diesem Computer und werden mit dem Server abgeglichen.`,
        { heading: 'E-Mail-Konto hinzufügen' },
        {
          steps: [
            `Öffnen Sie ${L('Preferences')}: das Zahnrad unten links, oder Cmd+, auf dem Mac und Strg+, auf anderen Systemen.`,
            `Wählen Sie ${quoted('Add Account')} am Ende der Liste links.`,
            'Wählen Sie Ihren Anbieter. Gmail und Microsoft öffnen ihre eigene Anmeldeseite im Browser; andere Anbieter fragen nach Adresse und Passwort.',
            'Warten Sie den ersten Abgleich ab. Bei großen Postfächern dauert das; Mails lassen sich schon lesen, während sie eintreffen.',
          ],
        },
        'Lehnt ein Anbieter Ihr normales Passwort ab, verlangt er meist ein App-Passwort. Das erstellen Sie in den Sicherheitseinstellungen Ihres E-Mail-Kontos.',
        { heading: 'Die Oberfläche' },
        {
          points: [
            `Die Leiste ganz links wechselt zwischen E-Mail, ${L('Calendar')}, ${L('Contacts')} und ${L('Views')}.`,
            'Daneben stehen Ihre Ordner und Labels, dann die Liste der Konversationen, dann die geöffnete Konversation.',
            `${quoted('Compose')} oben links beginnt eine neue Nachricht.`,
          ],
        },
      ],
    },
    {
      id: 'reading',
      title: 'Mails lesen und ordnen',
      blocks: [
        'Klicken Sie auf eine Konversation, um sie zu lesen. Mit den Schaltflächen darüber archivieren, löschen, verschieben oder beschriften Sie die Konversation, markieren sie als ungelesen oder mit einem Stern. Über die Kästchen wählen Sie mehrere Konversationen aus und bearbeiten sie zusammen.',
        { heading: 'Tabs im Posteingang' },
        `Der Posteingang lässt sich in die Tabs ${L('Primary')}, ${L('Promotions')}, ${L('Social')} und ${L('Updates')} teilen. Ein- und ausschalten unter ${path('Preferences', 'Mail')} mit ${quoted('Sort the inbox into Primary, Promotions, Social and Updates tabs')}.`,
        { heading: 'Wiedervorlage' },
        `${quoted('Snooze')} nimmt eine Konversation aus dem Posteingang und bringt sie zur gewählten Zeit zurück. Bis dahin liegt sie unter ${quoted('Snoozed')}. Sie kommt nur zurück, während ${N} läuft; war die App zu der Zeit geschlossen, kommt sie beim nächsten Start.`,
        { heading: 'Bilder in Mails' },
        `Absender können sehen, wann Sie die Bilder ihrer Mail laden. ${quoted('Automatically load images in viewed messages')} unter ${path('Preferences', 'Mail')} legt fest, ob das ohne Nachfrage geschieht.`,
        { heading: 'Regeln' },
        `Unter ${path('Preferences', 'Mail Rules')} legen Sie Regeln an, die neue Mails beim Eintreffen ablegen, beschriften oder markieren.`,
      ],
    },
    {
      id: 'search',
      title: 'Suchen',
      blocks: [
        'Tippen Sie in das Suchfeld über der Liste. Einfache Wörter durchsuchen alle Ihre Mails. Diese Wörter grenzen eine Suche ein:',
        {
          terms: [
            ['from:', 'der Absender, zum Beispiel from:anna@example.com'],
            ['to:', 'ein Empfänger'],
            ['subject:', 'Wörter im Betreff'],
            ['in:', 'ein Ordner oder Label, zum Beispiel in:sent'],
            ['is:', 'unread (ungelesen) oder starred (mit Stern)'],
            ['has:', 'attachment (mit Anhang)'],
            ['before:  after:', 'Mails, die vor oder nach einem Datum eingegangen sind'],
          ],
        },
        'Teile verbinden Sie mit AND und OR. Mehrere Wörter in Anführungszeichen werden als Wortfolge gesucht: from:anna AND subject:"Reise nach Wien".',
      ],
    },
    {
      id: 'writing',
      title: 'Schreiben und senden',
      blocks: [
        `${quoted('Compose')} öffnet eine neue Nachricht. Antworten schreiben Sie direkt unter der Konversation.`,
        { heading: 'Senden rückgängig machen' },
        `Nach ${quoted('Send')} bietet ein Hinweis unten im Hauptfenster einige Sekunden lang ${quoted('Undo')} an. Das hält die Mail zurück und öffnet den Entwurf wieder. Die Dauer stellen Sie unter ${path('Preferences', 'Mail')} mit ${quoted('After sending, enable undo for')} ein.`,
        { heading: 'Später senden' },
        `${quoted('Send Later')} im Schreibfenster sendet eine Nachricht zu einer Zeit Ihrer Wahl. Bis dahin wartet sie unter ${quoted('Drafts')}; ${quoted('Unschedule Send')} holt sie dort zurück. Der Computer muss zu der Zeit an sein und ${N} laufen.`,
        { heading: 'Erinnerungen' },
        `${quoted('Set Reminder')} holt eine gesendete Konversation wieder an den Anfang des Posteingangs, wenn bis zur gewählten Zeit niemand geantwortet hat.`,
        { heading: 'Signaturen und Vorlagen' },
        `Signaturen legen Sie unter ${path('Preferences', 'Signatures')} an und wählen eine pro Konto. Ein eingefügtes Bild wird auf diesem Computer gespeichert und reist in jeder Mail mit. Texte, die Sie immer wieder schreiben, gehören unter ${path('Preferences', 'Templates')}; im Schreibfenster fügen Sie sie ein.`,
        { heading: 'Rechtschreibung und Grammatik' },
        `${quoted('Check messages for spelling')} arbeitet auf diesem Computer. ${quoted('Check messages for grammar')} sendet den Text Ihres Entwurfs an einen LanguageTool-Server: den öffentlichen, oder Ihren eigenen, wenn Sie dessen Adresse unter ${quoted('Grammar check server')} eintragen.`,
      ],
    },
    {
      id: 'translate',
      title: 'Mails übersetzen',
      blocks: [
        `${N} übersetzt mit DeepL und Ihrem eigenen DeepL-Schlüssel. Ein kostenloser Schlüssel von deepl.com reicht für den normalen Gebrauch.`,
        {
          steps: [
            'Erstellen Sie in Ihrem Konto auf deepl.com einen API-Schlüssel.',
            `Tragen Sie ihn unter ${path('Preferences', 'Mail')} in der Zeile ${quoted('Translation (DeepL API key)')} ein.`,
            `Öffnen Sie eine Mail in einer anderen Sprache und wählen Sie ${quoted('Translate')} in der Leiste darüber. ${quoted('Show Original')} schaltet zurück.`,
          ],
        },
        'Im Schreibfenster übersetzt dieselbe Schaltfläche Ihren Text vor dem Senden. Mails, die Sie übersetzen, werden an DeepL gesendet.',
      ],
    },
    {
      id: 'calendar',
      title: 'Kalender und Kontakte',
      blocks: [
        `${L('Calendar')} zeigt die Kalender Ihrer Konten; dort legen Sie Termine an und ändern sie. Einladungen in Mails zeigen den Termin und lassen sich dort beantworten.`,
        `${L('Contacts')} zeigt die Adressbücher Ihrer Konten und die Personen, denen Sie geschrieben haben. Die Karte neben einer geöffneten Konversation zeigt, was Ihre Adressbücher über den Absender wissen.`,
      ],
    },
    {
      id: 'ai',
      title: 'KI und Verbindung zu Assistenten',
      blocks: [
        `KI ist aus, bis Sie sie unter ${path('Preferences', 'AI')} einschalten. Sie kann Mails zusammenfassen und Angaben herausziehen.`,
        {
          points: [
            'Auf diesem Computer: Apple Intelligence auf Macs, die es haben, oder ein kleines Modell, das die App herunterlädt. Ihre Mails werden nirgendwohin gesendet.',
            'Über OpenRouter mit Ihrem eigenen Schlüssel: schneller und leistungsfähiger, aber der Text der Mail geht an OpenRouter und an den Anbieter des gewählten Modells.',
          ],
        },
        { heading: 'MCP-Server' },
        `Unter ${path('Preferences', 'MCP Server')} können Sie einem Assistenten wie Claude Desktop erlauben, Ihre Mails über eine Verbindung auf diesem Computer zu lesen und zu durchsuchen. Das ist zunächst aus, und Sie wählen, welche Konten er sehen darf.`,
      ],
    },
    {
      id: 'shortcuts',
      title: 'Tastenkombinationen und Aussehen',
      blocks: [
        `${path('Preferences', 'Shortcuts')} zeigt alle Tastenkombinationen und lässt Sie jede ändern. Sie können auch einen fertigen Satz wählen, der Gmail, Outlook oder Apple Mail entspricht.`,
        `${path('Preferences', 'Appearance')} legt die Anordnung der Mail-Ansicht, helle oder dunkle Farben und die Größe der Oberfläche fest. ${quoted('Change Theme')} im Zahnrad-Menü zeigt alle installierten Designs.`,
      ],
    },
    {
      id: 'updates',
      title: 'Updates',
      blocks: [
        `${N} sucht beim Start und danach jede halbe Stunde nach einer neuen Version. Gibt es eine, bietet ein Hinweis im Fenster ${quoted('Download Now')} an. Öffnen Sie die geladene Datei und ersetzen Sie die alte App durch die neue; Mails und Einstellungen bleiben.`,
        `${quoted('Check for Updates')} im Programm-Menü sucht sofort. ${quoted('Automatically check for updates')} unter ${path('Preferences', 'General')} schaltet die automatische Suche aus.`,
      ],
    },
    {
      id: 'privacy',
      title: 'Ihre Daten und Datenschutz',
      blocks: [
        `Es gibt kein ${N}-Konto und keinen ${N}-Server. Mails, Einstellungen und Konto-Passwörter bleiben auf diesem Computer; die Passwörter sind mit einem Schlüssel aus dem Schlüsselbund des Systems verschlüsselt.`,
        `Alles liegt in diesem Ordner: ${dataFolder}`,
        { heading: 'Womit sich die App verbindet' },
        {
          points: [
            'Ihre E-Mail-Anbieter, um Mails, Kalender und Kontakte zu laden und zu senden.',
            'GitHub, um nach einer neuen Version zu suchen.',
            'Gravatar, um ein Bild zum Absender zu zeigen. Gesendet wird nur ein Fingerabdruck der Adresse.',
            'Webadressen in einer Mail, wenn deren Bilder geladen werden.',
            'DeepL, LanguageTool und OpenRouter, nur wenn Sie Übersetzung, Grammatikprüfung oder KI über OpenRouter nutzen.',
          ],
        },
      ],
    },
    {
      id: 'problems',
      title: 'Probleme lösen',
      blocks: [
        { heading: 'Ein Konto gleicht nicht mehr ab' },
        `Ein Hinweis über der Mail-Liste nennt das Konto. ${quoted('Reconnect')} meldet es neu an; das ist nötig, wenn Sie das Passwort geändert haben oder der Anbieter den Zugriff entzogen hat. ${quoted('Check Again')} versucht es nach einer Netzwerkstörung erneut.`,
        { heading: 'Mails fehlen oder sehen falsch aus' },
        `Unter ${path('Preferences', 'General')} lässt sich in der Gruppe ${quoted('Local Data')} der ${quoted('Cache')} zurücksetzen. ${N} lädt dann alle Mails neu vom Server. Auf dem Server wird nichts gelöscht.`,
        { heading: 'Neu anfangen' },
        `${quoted('Accounts and Settings')} in derselben Gruppe entfernt alle Konten und Einstellungen von diesem Computer. Mails auf dem Server bleiben; Entwürfe und Einstellungen, die nur hier gespeichert sind, gehen verloren.`,
        { heading: 'Das Fenster reagiert nicht' },
        `${path('Developer', 'Reload')} in der Menüleiste lädt das Fenster neu, ohne die App zu schließen.`,
        { heading: 'Genauer hinsehen' },
        `${quoted('Enable verbose IMAP / SMTP logging')} unter ${path('Preferences', 'General')} schreibt alles, was die App mit Ihren Mailservern austauscht, in Protokolldateien im Datenordner. Schalten Sie es danach wieder aus: die Protokolle wachsen schnell und enthalten Ihre Mails.`,
      ],
    },
  ];
}

// German for German locales, English for everyone else.
export function helpTopics(locale: string, dataFolder: string): HelpTopic[] {
  return (locale || '').toLowerCase().startsWith('de') ? german(dataFolder) : english(dataFolder);
}

function blockText(block: HelpBlock): string {
  if (typeof block === 'string') return block;
  if ('heading' in block) return block.heading;
  if ('steps' in block) return block.steps.join(' ');
  if ('terms' in block) return block.terms.map((pair) => pair.join(' ')).join(' ');
  return block.points.join(' ');
}

// Every word of the query must appear somewhere in the topic.
export function topicMatches(topic: HelpTopic, query: string): boolean {
  const haystack = [topic.title, ...topic.blocks.map(blockText)].join(' ').toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}
