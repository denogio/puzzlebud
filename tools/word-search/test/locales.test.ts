// The word search's words, in every language: levels, themes, the sheet's
// sentences and the word lists themselves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { LEVELS } from '../src/levels.ts';
import { THEMES, WORD_LANGS } from '../src/code.ts';
import { listOf } from '../src/words.ts';
import { messageKeys } from '../../../packages/core/src/i18n.ts';
import { DIR, locales, t } from './helpers.ts';

test('the word search speaks Danish and English, with the same keys', () => {
  assert.deepEqual(Object.keys(locales).sort(), ['da', 'en']);
  assert.deepEqual(messageKeys(locales.da!).sort(), messageKeys(locales.en!).sort());
  assert.equal(t('da')('tool.name'), 'Ordjagt');
  assert.equal(t('en')('tool.name'), 'Word Hunt');
});

test('every level, theme, direction and language has its words', () => {
  for (const lang of Object.keys(locales)) {
    const tr = t(lang);
    const keys = [
      ...LEVELS.map((l) => `level.${l.key}`), ...LEVELS.map((l) => `sheet.dirs.${l.reading}`),
      ...THEMES.map((k) => `theme.${k}`), ...THEMES.map((k) => `sheet.title.${k}`),
      ...WORD_LANGS.map((k) => `wordLang.${k}`), ...WORD_LANGS.map((k) => `sheet.about.${k}`),
      'option.theme', 'option.wordLang', 'stat.work', 'stat.words', 'stat.falseStarts',
      'play.intro', 'play.found', 'play.allFound', 'play.already', 'play.miss',
      'sheet.find', 'sheet.list', 'sheet.task', 'sheet.solution'
    ];
    for (const key of keys) assert.notEqual(tr(key, { count: 2 }), key, `${lang} ${key}`);
  }
  assert.deepEqual(LEVELS.map((l) => t('da')(`level.${l.key}`)), ['Let', 'Mellem', 'Svær', 'Meget svær', 'Ekspert']);
  assert.equal(t('en')('play.found', { word: 'CAT', count: 1 }), 'Found: CAT! 1 word to go.');
});

test('the word lists: every theme in every language, plain lowercase words of the alphabet, no word twice', () => {
  for (const lang of WORD_LANGS) {
    const alphabet = listOf(locales[lang]!, 'words.alphabet', lang).join('');
    if (lang === 'da') for (const ch of 'ÆØÅ') assert.ok(alphabet.includes(ch), `the Danish filler has ${ch}`);
    for (const theme of THEMES) {
      const raw = (locales[lang]!.words as Record<string, string>)[theme]!;
      assert.equal(raw, raw.toLocaleLowerCase(lang), `${lang} ${theme}: lowercase in the file`);
      const words = listOf(locales[lang]!, `words.${theme}`, lang);
      assert.ok(words.length >= 30, `${lang} ${theme}: ${words.length} words`);
      assert.equal(new Set(words).size, words.length, `${lang} ${theme}: a word twice`);
      for (const w of words) {
        assert.ok([...w].every((ch) => alphabet.includes(ch)), `${lang} ${theme}: ${w}`);
        assert.ok(w.length >= 3, `${lang} ${theme}: ${w} is short`);
      }
    }
  }
  const da = listOf(locales.da!, 'words.animals', 'da');
  assert.ok(da.some((w) => /[ÆØÅ]/.test(w)), 'Danish words use æ, ø and å');
});

// Letters a child reads that are not ASCII, outside a comment, are words that
// belong in a locale file. The source may keep a few signs.
test('no Danish (or other) words are written into the code', async () => {
  const files = (await readdir(DIR + 'src')).filter((f) => f.endsWith('.ts'));
  for (const f of files) {
    const src = await readFile(`${DIR}src/${f}`, 'utf8');
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const strange = code.match(/[^\x00-\x7f×·…–]/g);
    assert.equal(strange, null, `${f}: ${strange?.join('')}`);
  }
});
