// The crossword's words, in every language: levels, the sheet's sentences,
// and the word lists with their clues.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { LEVELS } from '../src/levels.ts';
import { THEMES, WORD_LANGS } from '../src/code.ts';
import { wordData } from '../src/words.ts';
import { PICTURED } from '../src/pictures.ts';
import { messageKeys } from '../../../packages/core/src/i18n.ts';
import { DIR, locales, t } from './helpers.ts';

test('the crossword speaks Danish and English, with the same keys', () => {
  assert.deepEqual(Object.keys(locales).sort(), ['da', 'en']);
  assert.deepEqual(messageKeys(locales.da!).sort(), messageKeys(locales.en!).sort());
  assert.equal(t('da')('tool.name'), 'Kryds og tværs');
  assert.equal(t('en')('tool.name'), 'Crossword');
});

test('every level, theme, direction and language has its words', () => {
  for (const lang of Object.keys(locales)) {
    const tr = t(lang);
    const keys = [
      ...LEVELS.map((l) => `level.${l.key}`), ...THEMES.map((k) => `theme.${k}`),
      ...WORD_LANGS.map((k) => `wordLang.${k}`), ...WORD_LANGS.map((k) => `sheet.about.${k}`),
      'option.wordLang', 'stat.work', 'stat.words', 'stat.crossings', 'stat.unaided', 'levelInfo.words',
      'play.intro', 'sheet.title', 'sheet.intro.picture', 'sheet.intro.text', 'sheet.given',
      'sheet.across', 'sheet.down', 'sheet.task', 'sheet.solution'
    ];
    for (const key of keys) assert.notEqual(tr(key, { count: 2, theme: 'x' }), key, `${lang} ${key}`);
  }
  assert.deepEqual(LEVELS.map((l) => t('da')(`level.${l.key}`)), ['Let', 'Mellem', 'Svær', 'Meget svær', 'Ekspert']);
  assert.deepEqual(LEVELS.map((l) => t('en')(`level.${l.key}`)), ['Easy', 'Medium', 'Hard', 'Very hard', 'Expert']);
});

test('the word lists: the same ids in both languages, plain lowercase words, a clue and a level each', () => {
  const ids = WORD_LANGS.map((lang) => Object.keys(wordData(locales[lang]!, lang)));
  assert.deepEqual(ids[0], ids[1], 'the same ids in the same order');
  for (const lang of WORD_LANGS) {
    const letters = lang === 'da' ? /^[a-zæøå]+$/ : /^[a-z]+$/;
    const words = Object.values(wordData(locales[lang]!, lang));
    assert.equal(new Set(words.map((w) => w.word)).size, words.length, `${lang}: a word twice`);
    for (const w of words) {
      assert.match(w.word, letters, `${lang}: ${w.word}`);
      assert.ok(w.word.length >= 3, `${lang}: ${w.word} is short`);
      assert.ok(['1', '2', '3'].includes(w.level), `${lang}: ${w.word} level ${w.level}`);
      assert.ok(w.clue.length >= 8 && w.clue.length <= 70, `${lang}: the clue for ${w.word}`);
      assert.ok(!w.clue.toLocaleLowerCase(lang).includes(w.word), `${lang}: the clue for ${w.word} gives it away`);
    }
  }
  const da = Object.values(wordData(locales.da!, 'da')).map((w) => w.word).join('');
  for (const ch of 'æøå') assert.ok(da.includes(ch), `Danish words use ${ch}`);
});

test('every word with a drawing is on both lists, plain level-1 words', () => {
  for (const lang of WORD_LANGS) {
    const data = wordData(locales[lang]!, lang);
    for (const id of PICTURED) {
      assert.ok(data[id], `${lang}: ${id}`);
      assert.equal(data[id]!.level, '1', `${lang}: ${id}`);
    }
  }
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
