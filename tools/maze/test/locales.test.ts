// The maze's words, in every language: every level, every story, every
// hiding place and every item has its text, and no text is left in the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { LEVELS } from '../src/levels.ts';
import { ANIMAL_KEYS, STORIES, animalFor } from '../src/themes.ts';
import { toolTexts } from '../../../packages/core/test/helpers.ts';

const DIR = new URL('..', import.meta.url).pathname;
const { locales, t } = await toolTexts(DIR);

test('the maze speaks Danish and English', () => {
  assert.deepEqual(Object.keys(locales).sort(), ['da', 'en']);
  assert.equal(t('da')('tool.name'), 'Smutvej');
  assert.equal(t('en')('tool.name'), 'Wayfinder');
});

test('every level and every story has its words in every language', () => {
  for (const lang of Object.keys(locales)) {
    const tr = t(lang);
    const level = (key: string) => tr(`level.${key}`);
    for (const l of LEVELS) assert.notEqual(level(l.key), `level.${l.key}`, `${lang} level ${l.key}`);
    for (const key of ANIMAL_KEYS) {
      const a = animalFor(key, tr);
      for (const text of [a.title, a.story, a.parent, a.parentLower, a.childName, ...a.spots.map((s) => s.name), ...a.clues.map((c) => c.label)]) {
        assert.ok(!text.startsWith('story.'), `${lang} ${key}: ${text}`);
      }
      assert.equal(a.spots.length, STORIES[key].spots.length);
    }
  }
});

test('the stories in each language name only the places and items the drawing has', () => {
  for (const [lang, messages] of Object.entries(locales)) {
    const stories = messages.story as Record<string, { spot: Record<string, string>; item: Record<string, string> }>;
    assert.deepEqual(Object.keys(stories), [...ANIMAL_KEYS], lang);
    for (const key of ANIMAL_KEYS) {
      assert.deepEqual(Object.keys(stories[key]!.spot).sort(), [...STORIES[key].spots].sort(), `${lang} ${key} spots`);
      assert.deepEqual(Object.keys(stories[key]!.item).sort(), [...STORIES[key].items].sort(), `${lang} ${key} items`);
    }
  }
});

test('the Danish words are the words the sheets always had', () => {
  const da = t('da');
  const fox = animalFor('fox', da);
  assert.equal(fox.title, 'Skumringsskovens Eventyrlabyrint');
  assert.equal(fox.parent, 'Mor-ræv');
  assert.deepEqual(LEVELS.map((l) => da(`level.${l.key}`)), ['Let', 'Mellem', 'Svær', 'Meget svær', 'Ekspert', 'Mester']);
  assert.equal(da('play.collected', { got: 2, count: 5 }), 'Du samlede 2 af 5 ting.');
  assert.equal(t('en')('play.collected', { got: 1, count: 1 }), 'You collected 1 of 1 thing.');
});

// Letters a child reads that are not ASCII, outside a comment, are words that
// belong in a locale file. The source may keep a few signs (× · …).
test('no Danish (or other) words are written into the code', async () => {
  const files = (await readdir(DIR + 'src')).filter((f) => f.endsWith('.ts'));
  for (const f of files) {
    const src = await readFile(new URL(`../src/${f}`, import.meta.url), 'utf8');
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const strange = code.match(/[^\x00-\x7f×·…–]/g);
    assert.equal(strange, null, `${f}: ${strange?.join('')}`);
  }
});
