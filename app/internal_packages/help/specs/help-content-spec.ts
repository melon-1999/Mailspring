import fs from 'fs';
import path from 'path';
import { helpTopics, topicMatches } from '../lib/help-content';

const source = fs.readFileSync(path.join(__dirname, '..', 'lib', 'help-content.ts'), 'utf8');
const en = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', '..', '..', 'lang', 'en.json'), 'utf8')
);

describe('help content', () => {
  const english = helpTopics('en-US', '/data');
  const german = helpTopics('de-DE', '/data');

  it('has the same topics in both languages', () => {
    expect(german.map((t) => t.id)).toEqual(english.map((t) => t.id));
    expect(new Set(english.map((t) => t.id)).size).toEqual(english.length);
  });

  it('shows German only for German locales', () => {
    expect(helpTopics('de', '/data')[0].title).toEqual('Erste Schritte');
    expect(helpTopics('fr-FR', '/data')[0].title).toEqual('Getting started');
    expect(helpTopics('', '/data')[0].title).toEqual('Getting started');
  });

  // A label that is not in the language file would be shown in English inside German text,
  // and usually means the interface text it quotes was renamed.
  it('quotes only interface texts that exist', () => {
    const quotedLabels = new Set<string>();
    for (const call of source.match(/(?:L|quoted|path)\(([^()]*)\)/g) || []) {
      for (const label of call.match(/'((?:[^'\\]|\\.)*)'/g) || []) {
        quotedLabels.add(label.slice(1, -1).replace(/\\'/g, "'"));
      }
    }
    expect(quotedLabels.size).toBeGreaterThan(20);
    const missing = [...quotedLabels].filter((label) => !(label in en));
    expect(missing).toEqual([]);
  });

  it('names the data folder it was given', () => {
    const privacy = english.find((t) => t.id === 'privacy');
    expect(privacy.blocks.some((b) => typeof b === 'string' && b.includes('/data'))).toBe(true);
  });

  it('finds topics by words in their title or text', () => {
    const matches = (q: string) => english.filter((t) => topicMatches(t, q)).map((t) => t.id);
    expect(matches('')).toEqual(english.map((t) => t.id));
    expect(matches('deepl key')).toContain('translate');
    expect(matches('DEEPL')).toContain('translate');
    expect(matches('zzzz')).toEqual([]);
  });
});
