// The texts: plain JSON per language (packages/core/locales and each tool's
// locales), looked up with t('key', params). Plurals and numbers go through
// Intl. Every language has every key, and every key the code asks for exists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { translator, pickLang, mergeMessages, messageKeys, formatNumber } from '../src/i18n.ts';
import { loadLocales, findTools, root } from '../../../scripts/page.ts';
import type { Messages } from '../src/i18n.ts';

const MESSAGES: Messages = {
  hello: 'Hej {name}',
  count: { one: '{count} ting', other: '{count} ting' },
  dots: { one: '{count} dot', other: '{count} dots' },
  deep: { er: { key: 'dybt' } }
};

test('t() fills in names, finds dotted keys and falls back', () => {
  const t = translator('da', MESSAGES, { only: 'in English' });
  assert.equal(t('hello', { name: 'Birk' }), 'Hej Birk');
  assert.equal(t('deep.er.key'), 'dybt');
  assert.equal(t('only'), 'in English', 'a key missing in the language comes from the fallback');
  assert.equal(t('nowhere.at.all'), 'nowhere.at.all', 'a key missing everywhere shows itself');
  assert.equal(t('hello'), 'Hej {name}', 'a missing name stays visible');
});

test('plurals and numbers go through Intl', () => {
  const en = translator('en', MESSAGES);
  assert.equal(en('dots', { count: 1 }), '1 dot');
  assert.equal(en('dots', { count: 3 }), '3 dots');
  assert.equal(en('dots', { count: 0 }), '0 dots');
  assert.equal(en('dots', { count: 12000 }), '12,000 dots');
  assert.equal(translator('da', MESSAGES)('count', { count: 12000 }), '12.000 ting');
  assert.equal(formatNumber('da', 1234), '1.234');
});

test('the language: hash, then ?lang=, then the browser, then English', () => {
  const supported = ['da', 'en'];
  assert.equal(pickLang({ hash: '#ark=8P7DS0&lang=da', search: '?lang=en', supported }), 'da');
  assert.equal(pickLang({ search: '?lang=da', languages: ['en-GB'], supported }), 'da');
  assert.equal(pickLang({ languages: ['de-DE', 'da-DK', 'en'], supported }), 'da');
  assert.equal(pickLang({ languages: ['DA'], supported }), 'da');
  assert.equal(pickLang({ languages: ['de', 'fr'], supported }), 'en');
  assert.equal(pickLang({ search: '?lang=xx', hash: '#lang=yy', supported }), 'en', 'unknown languages are passed over');
  assert.equal(pickLang({ supported }), 'en');
});

test('a tool cannot shadow a shared text', () => {
  assert.throws(() => mergeMessages({ core: { print: 'a' } }, { core: { print: 'b' } }), /core\.print/);
  assert.deepEqual(messageKeys(mergeMessages({ a: { b: 'x' } }, { a: { c: 'y' } })), ['a.b', 'a.c']);
});

test('the shared texts: da and en, the same keys', async () => {
  const read = async (lang: string) => JSON.parse(await readFile(join(root, 'packages/core/locales', `${lang}.json`), 'utf8')) as Messages;
  const files = (await readdir(join(root, 'packages/core/locales'))).sort();
  assert.deepEqual(files, ['da.json', 'en.json']);
  assert.deepEqual(messageKeys(await read('en')).sort(), messageKeys(await read('da')).sort());
});

// Every literal key in the code ('core.print', 'sheet.collect', ...) must be
// in the texts of every language. Keys built at run time (level.<key>,
// story.<animal>.…) are checked by the tools' own tests.
const KEY = /['"`]((?:language|core|frame|tool|page|level|option|stat|action|play|sheet|story|age)\.[a-zA-Z][\w.-]*[a-zA-Z0-9])['"`]/g;

async function sources(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...await sources(p));
    else if (/\.(ts|html)$/.test(e.name)) out.push(p);
  }
  return out;
}

async function keysUsed(dirs: string[]): Promise<Set<string>> {
  const used = new Set<string>();
  for (const dir of dirs) {
    for (const file of await sources(dir)) {
      let src = await readFile(file, 'utf8');
      // Examples in comments are not asked for.
      if (file.endsWith('.ts')) src = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      for (const m of src.matchAll(KEY)) if (!/\.(json|html|ts|css)$/.test(m[1]!)) used.add(m[1]!);
      for (const m of src.matchAll(/data-i18n(?:-[\w-]+)?="([^"]+)"|\{\{t:([^}]+)\}\}/g)) used.add((m[1] ?? m[2])!);
    }
  }
  return used;
}

test('every key the code asks for is there, in every language of every tool', async () => {
  const shared = await keysUsed([join(root, 'packages/core/src'), join(root, 'packages/core/ui'), join(root, 'scripts')]);
  const dirs = [...await findTools(join(root, 'tools')), ...await findTools(join(root, 'packages/core/test/fixtures'))];
  for (const dir of dirs) {
    const own = await keysUsed([join(dir, 'src')]);
    const locales = await loadLocales(dir);
    assert.deepEqual(Object.keys(locales).sort(), ['da', 'en']);
    for (const [lang, messages] of Object.entries(locales)) {
      const have = new Set(messageKeys(messages));
      const missing = [...shared, ...own].filter((k) => !have.has(k));
      assert.deepEqual(missing, [], `${dir.slice(root.length + 1)} ${lang}`);
    }
  }
});
