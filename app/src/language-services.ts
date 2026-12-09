import http from 'http';
import https from 'https';
import KeyManager from './key-manager';
import { localized } from './intl';

/**
 * The outside services behind grammar check and translation, and where their settings live:
 * a LanguageTool server the user can point at their own, and DeepL with the user's own key.
 */

export const DEFAULT_LANGUAGETOOL_SERVER = 'https://api.languagetool.org';
const LANGUAGETOOL_SERVER_CONFIG = 'core.composing.grammarCheckServer';

/** KeyManager's name for the DeepL key. Config only records that one exists. */
const DEEPL_KEY_NAME = 'deepl-api-key';
const DEEPL_HAS_KEY_CONFIG = 'core.translation.deeplHasKey';

/** DeepL texts per request (developers.deepl.com, "Translating large volumes"). */
const DEEPL_MAX_TEXTS = 50;

export class LanguageServiceError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'LanguageServiceError';
    this.statusCode = statusCode;
  }
}

/**
 * POSTs from Node rather than with the page's fetch: DeepL and a self-hosted LanguageTool send
 * no CORS headers, so the page's request would be blocked.
 */
function post(
  url: string,
  headers: { [name: string]: string },
  body: string,
  timeout: number
): Promise<any> {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const lib = target.protocol === 'http:' ? http : https;
    const req = lib.request(
      target,
      {
        method: 'POST',
        headers: { ...headers, 'Content-Length': Buffer.byteLength(body) },
        timeout,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          if (res.statusCode < 200 || res.statusCode >= 300) {
            let message = text.trim();
            try {
              message = JSON.parse(text).message || message;
            } catch (err) {
              // LanguageTool answers errors in plain text
            }
            reject(new LanguageServiceError(res.statusCode, message || `HTTP ${res.statusCode}`));
            return;
          }
          try {
            resolve(JSON.parse(text));
          } catch (err) {
            reject(new LanguageServiceError(res.statusCode, 'The answer was not JSON.'));
          }
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error(localized('The request timed out.'))));
    req.on('error', reject);
    req.end(body);
  });
}

export function languageToolServer(): string {
  const configured = ((AppEnv.config.get(LANGUAGETOOL_SERVER_CONFIG) as string) || '').trim();
  return (configured || DEFAULT_LANGUAGETOOL_SERVER).replace(/\/+$/, '');
}

export function setLanguageToolServer(url: string) {
  AppEnv.config.set(LANGUAGETOOL_SERVER_CONFIG, url.trim() || null);
}

/** Runs LanguageTool's `/v2/check` and returns its response as it came. */
export function checkGrammar(params: { text: string; language: string; disabledRules: string[] }) {
  const form = new URLSearchParams({ text: params.text, language: params.language });
  if (params.disabledRules.length) {
    form.set('disabledRules', params.disabledRules.join(','));
  }
  return post(
    `${languageToolServer()}/v2/check`,
    { 'Content-Type': 'application/x-www-form-urlencoded' },
    form.toString(),
    15000
  );
}

export function hasDeepLKey(): boolean {
  return AppEnv.config.get(DEEPL_HAS_KEY_CONFIG) === true;
}

export async function setDeepLKey(key: string | null) {
  if (key) {
    await KeyManager.replacePassword(DEEPL_KEY_NAME, key.trim());
    AppEnv.config.set(DEEPL_HAS_KEY_CONFIG, true);
  } else {
    await KeyManager.deletePassword(DEEPL_KEY_NAME);
    AppEnv.config.set(DEEPL_HAS_KEY_CONFIG, false);
  }
}

/** DeepL wants a regional variant where it has several; the rest are the code in capitals. */
function deepLTargetLanguage(lang: string) {
  return { en: 'EN-US', pt: 'PT-PT' }[lang] || lang.toUpperCase();
}

async function deepLRequest(key: string, texts: string[], targetLang: string): Promise<string[]> {
  // Keys of the free plan end in ":fx" and only work on their own host.
  const host = key.endsWith(':fx') ? 'api-free.deepl.com' : 'api.deepl.com';
  const response = await post(
    `https://${host}/v2/translate`,
    { 'Content-Type': 'application/json', Authorization: `DeepL-Auth-Key ${key}` },
    JSON.stringify({ text: texts, target_lang: deepLTargetLanguage(targetLang) }),
    15000
  );
  return response.translations.map((t: { text: string }) => t.text);
}

/** Translates each text with DeepL; the answers come back in the same order. */
export async function translateTexts(texts: string[], targetLang: string): Promise<string[]> {
  const key = hasDeepLKey() && (await KeyManager.getPassword(DEEPL_KEY_NAME));
  if (!key) {
    throw new LanguageServiceError(401, localized('No DeepL API key is saved.'));
  }
  const translated: string[] = [];
  for (let i = 0; i < texts.length; i += DEEPL_MAX_TEXTS) {
    translated.push(...(await deepLRequest(key, texts.slice(i, i + DEEPL_MAX_TEXTS), targetLang)));
  }
  return translated;
}

/** Whether DeepL accepts the key, checked with a one-word translation. */
export async function deepLKeyError(key: string): Promise<string | null> {
  try {
    await deepLRequest(key.trim(), ['Hello'], 'de');
    return null;
  } catch (err) {
    return err.statusCode === 403 ? localized('DeepL rejected the key.') : err.message;
  }
}
