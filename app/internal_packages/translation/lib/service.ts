import { LRUCache } from 'lru-cache';
import {
  QuotedHTMLTransformer,
  localized,
  Actions,
  LanguageServices,
  RegExpUtils,
  getCurrentLocale,
} from 'mailspring-exports';

export const TranslatePopupOptions = {
  English: 'en',
  Spanish: 'es',
  Russian: 'ru',
  Chinese: 'zh',
  Arabic: 'ar',
  French: 'fr',
  German: 'de',
  Italian: 'it',
  Japanese: 'ja',
  Portuguese: 'pt',
  Hindi: 'hi',
  Korean: 'ko',
};

export const AllLanguages = {
  az: 'Azerbaijan',
  ml: 'Malayalam',
  sq: 'Albanian',
  mt: 'Maltese',
  am: 'Amharic',
  mk: 'Macedonian',
  en: 'English',
  mi: 'Maori',
  ar: 'Arabic',
  mr: 'Marathi',
  hy: 'Armenian',
  mhr: 'Mari',
  af: 'Afrikaans',
  mn: 'Mongolian',
  eu: 'Basque',
  de: 'German',
  ba: 'Bashkir',
  ne: 'Nepali',
  be: 'Belarusian',
  no: 'Norwegian',
  bn: 'Bengali',
  pa: 'Punjabi',
  my: 'Burmese',
  pap: 'Papiamento',
  bg: 'Bulgarian',
  fa: 'Persian',
  bs: 'Bosnian',
  pl: 'Polish',
  cy: 'Welsh',
  pt: 'Portuguese',
  hu: 'Hungarian',
  ro: 'Romanian',
  vi: 'Vietnamese',
  ru: 'Russian',
  ht: 'Haitian (Creole)',
  ceb: 'Cebuano',
  gl: 'Galician',
  sr: 'Serbian',
  nl: 'Dutch',
  si: 'Sinhala',
  mrj: 'Hill Mari',
  sk: 'Slovakian',
  el: 'Greek',
  sl: 'Slovenian',
  ka: 'Georgian',
  sw: 'Swahili',
  gu: 'Gujarati',
  su: 'Sundanese',
  da: 'Danish',
  tg: 'Tajik',
  he: 'Hebrew',
  th: 'Thai',
  yi: 'Yiddish',
  tl: 'Tagalog',
  id: 'Indonesian',
  ta: 'Tamil',
  ga: 'Irish',
  tt: 'Tatar',
  it: 'Italian',
  te: 'Telugu',
  is: 'Icelandic',
  tr: 'Turkish',
  es: 'Spanish',
  udm: 'Udmurt',
  kk: 'Kazakh',
  uz: 'Uzbek',
  kn: 'Kannada',
  uk: 'Ukrainian',
  ca: 'Catalan',
  ur: 'Urdu',
  ky: 'Kyrgyz',
  fi: 'Finnish',
  zh: 'Chinese',
  fr: 'French',
  ko: 'Korean',
  hi: 'Hindi',
  xh: 'Xhosa',
  hr: 'Croatian',
  km: 'Khmer',
  cs: 'Czech',
  lo: 'Laotian',
  sv: 'Swedish',
  la: 'Latin',
  gd: 'Scottish',
  lv: 'Latvian',
  et: 'Estonian',
  lt: 'Lithuanian',
  eo: 'Esperanto',
  lb: 'Luxembourgish',
  jv: 'Javanese',
  mg: 'Malagasy',
  ja: 'Japanese',
  ms: 'Malay',
};

// Languages that are so close in writing that Chromium's language detector regularly
// mistakes one for the other (reporting isReliable: true at 100%), and whose readers do not
// need a translation between them. Serbian is not listed because it is often written in
// Cyrillic, which a Croatian or Bosnian reader may reasonably want translated.
const IndistinguishableLanguages = [['hr', 'bs']];

function languagesLike(lang: string): string[] {
  return IndistinguishableLanguages.find((group) => group.includes(lang)) || [lang];
}

export function isSameLanguage(a: string, b: string) {
  return languagesLike(a).includes(b);
}

export function includesLanguage(langs: string[], lang: string) {
  return langs.some((l) => isSameLanguage(l, lang));
}

export function withoutLanguage(langs: string[], lang: string) {
  return langs.filter((l) => !isSameLanguage(l, lang));
}

/**
 * The name to show for a detected language. If we can't tell which of several languages it
 * is, prefer the one the user's system is set to, and otherwise name all of them.
 */
export function nameForDetectedLanguage(lang: string, systemLocale = window.navigator.language) {
  const candidates = languagesLike(lang);
  const systemLang = systemLocale.split('-')[0];
  return candidates.includes(systemLang)
    ? languageName(systemLang)
    : candidates.map((l) => languageName(l)).join('/');
}

/**
 * A language's name in the interface language ("Deutsch", "Türkisch"). Codes the system does
 * not know (it echoes them back) keep their English name from AllLanguages.
 */
export function languageName(code: string): string {
  try {
    const name = new Intl.DisplayNames([getCurrentLocale() || 'en'], { type: 'language' }).of(code);
    if (name && name !== code) return name;
  } catch (err) {
    // not a well-formed language code
  }
  return AllLanguages[code] || code;
}

/**
 * Whether translation can run. Without a DeepL key it offers to open the preferences where
 * the key is entered, unless `silent`.
 */
export function ensureTranslationKey(silent = false): boolean {
  if (LanguageServices.hasDeepLKey()) return true;
  if (silent) return false;

  const chosen = require('@electron/remote').dialog.showMessageBoxSync(AppEnv.getCurrentWindow(), {
    type: 'info',
    message: localized('Translation needs a DeepL API key'),
    detail: localized(
      'Mailspring translates with DeepL and your own API key. Add the key in Preferences > Mail.'
    ),
    buttons: [localized('Cancel'), localized('Open Preferences')],
    defaultId: 1,
    cancelId: 0,
  });
  if (chosen === 1) {
    Actions.openPreferences();
    Actions.switchPreferencesTab('Mail');
  }
  return false;
}

function forEachTranslatableText(doc: Document, callback: (el: Node, text: string) => void) {
  const textWalker = document.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const urlRegexp = RegExpUtils.urlRegex({ matchStartOfString: true, matchTailOfString: true });
  const usaAddressRegexp = /, [A-Z]{2},? [A-Z]{2,3},? [\d]{5}/; // matches ", CA 94114"

  while (textWalker.nextNode()) {
    const node = textWalker.currentNode;
    if (['SCRIPT', 'STYLE', 'LINK', 'META', 'TITLE'].includes(node.parentElement.tagName)) {
      continue;
    }

    if (node.parentElement.closest('.notranslate')) {
      continue; // the HTML explicitly requests this text not be translated
    }

    const text = node.textContent.replace(/\s{2,}/g, ' ');
    if (!/[A-Za-z\p{L}]+/u.test(text)) {
      continue; // there are no latin or unicode letters in the string
    }
    if (urlRegexp.test(text.trim())) {
      continue; // purely a plaintext link
    }

    if (text.length < 250 && usaAddressRegexp.test(text)) {
      continue; // looks very much like a US address. Don't awkwardly translate these
    }

    const closestWithFont = node.parentElement.closest('[style*=font]');
    if (closestWithFont instanceof HTMLElement) {
      const family = closestWithFont.style.fontFamily || closestWithFont.style.font || '';
      if (
        family.includes('monospace') ||
        family.includes('Monaco') ||
        family.includes('Lucida Console') ||
        family.includes('Courier')
      ) {
        continue; // the text is in a monospace font and is probably a meaningful "value / variable"
      }

      const size = Number((closestWithFont.style.fontSize || '').replace(/[A-Za-z]+/g, ''));
      if (size > 0 && size < 12) {
        continue; // the text is tiny or hidden, don't waste translation characters on footer stuff
      }
    }

    if (text.length > 2) {
      // we will translate this text. But trim out large blocks of whitespace that may
      // exist in the raw textContent to avoid those counting as translation characters.
      // NOTE: We use node.textContent here, not the trimmed version. The leading/trailing
      // space are necessary for things like <span>this is a <a>link</a></span>
      callback(node, text);
    }
  }
}

// We maintain a cache of blocks of text we've translated. Because the user may have a whole
// mailbox of very similar or templated emails, this can cut down on the amount of text we
// need to translate for a new email dramatically.
const translatedSnippetCache = new LRUCache<string, string>({ max: 1000 });
let translatedSnippetLang = '';

export async function translateMessageBody(
  html: string,
  targetLang?: string,
  silent = false
): Promise<string | false> {
  if (translatedSnippetLang !== targetLang) {
    translatedSnippetCache.clear();
    translatedSnippetLang = targetLang;
  }

  const replyHtml = QuotedHTMLTransformer.removeQuotedHTML(html);

  // Break the document down into text blocks to translate, rather than send the HTML: DeepL
  // bills by the character.
  const domParser = new DOMParser();
  const doc = domParser.parseFromString(replyHtml, 'text/html');
  const toTranslate: string[] = [];

  // because LRU cache can change while the req is in flight
  const skipped: { [text: string]: string } = {};
  let totalChars = 0;

  forEachTranslatableText(doc, (node, text) => {
    const t = translatedSnippetCache.get(text);
    if (t) {
      skipped[text] = t;
      return;
    }
    if (totalChars > 5000) {
      return;
    }
    totalChars += text.length;
    toTranslate.push(text.replace(/\u00a0/g, ' '));
  });

  let results: string[] = [];

  if (toTranslate.length > 0) {
    try {
      const translated = await LanguageServices.translateTexts(
        toTranslate.map((text) => text.trim()),
        targetLang
      );
      // DeepL drops the spaces around a text, which separate it from its neighbours, as in
      // <span>this is a <a>link</a></span>.
      results = translated.map((text, i) => {
        const [, leading, trailing] = /^(\s*)[\s\S]*?(\s*)$/.exec(toTranslate[i]);
        return `${leading}${text}${trailing}`;
      });
    } catch (error) {
      Actions.closePopover();
      if (!silent) {
        AppEnv.showErrorDialog({
          title: localized('Language Conversion Failed'),
          message: error.message,
        });
      }
      return false;
    }
  }

  // Merge the results back in to the original document by traversing it in the same order
  // and inserting the result back in. Note that we have saved our cache hits into `skipped`
  // and read them from there to be 100% sure the translation indexes still align with the doc.
  forEachTranslatableText(doc, (node, text) => {
    if (skipped[text]) {
      node.textContent = skipped[text];
    } else {
      const translated = results.shift();
      if (translated !== undefined) {
        node.textContent = translated;
        translatedSnippetCache.set(text, translated);
      } else {
        // we may have hit the `totalChars` per-email translation limit.
        // nothing more to do here!
      }
    }
  });

  // Put the quoted text back in!
  return QuotedHTMLTransformer.appendQuotedHTML(doc.body.innerHTML, html);
}
