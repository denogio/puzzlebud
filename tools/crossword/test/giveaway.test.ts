// No two words on a sheet give each other away: a clue that names another
// word on the same sheet, or a word that stands inside another, hands the
// child an answer for free.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, verify, clash } from '../src/engine.ts';
import { LEVELS } from '../src/levels.ts';
import { WORD_LANGS } from '../src/code.ts';
import { wordData, formsOf, names, giveaways, entriesOf, namesItself, partsOf } from '../src/words.ts';
import { locales, LANGS } from './helpers.ts';
import type { Entry } from '../src/engine.ts';

const MANY = Array.from({ length: 80 }, (_, i) => ((i + 1) * 2246822519) >>> 9);

test('a clue names a word when it uses it, a form of it, or holds it in a longer word', () => {
  const yes: [string, string[], string][] = [
    ['Man bruger den morgen og aften.', ['morgen'], 'da'],
    ['Den falder fra skyerne og gør dig våd.', ['sky'], 'da'],
    ['Et dyr på bondegården, der siger øf.', ['gård'], 'da'],
    ['Man bruger den med tandpasta.', ['tand'], 'da'],
    ['Her lærer børn at læse.', ['lærer'], 'da'],
    ['Man låner bøger her.', ['bog', 'bøger'], 'da'],
    ['It flies high above the clouds.', ['cloud'], 'en'],
    ['You put it on bread. Mice like it.', ['mouse', 'mice'], 'en'],
    ['It is a big car.', ['car'], 'en']
  ];
  for (const [clue, forms, lang] of yes) assert.ok(names(clue, forms, lang), `${clue} names ${forms[0]}`);
  const no: [string, string[], string][] = [
    ['Her bor en landmand med køer og høns.', ['and'], 'da'],
    ['A pink animal with a curly tail.', ['cat'], 'en']
  ];
  for (const [clue, forms, lang] of no) assert.ok(!names(clue, forms, lang), `${clue} does not name ${forms[0]}`);
});

test('a clue gives its own answer away when it holds the word or a part of it', () => {
  assert.deepEqual(partsOf('Jordbær', 'da'), ['jor', 'dbær', 'jord', 'bær']);
  const yes: [string, string, string][] = [
    ['fødselsdag', 'Den dag, hvor du bliver et år ældre.', 'da'],
    ['jordbær', 'Et sødt, rødt bær med små prikker udenpå.', 'da'],
    ['bedstemor', 'Din mors eller fars mor.', 'da'],
    ['tandbørste', 'Man børster tænderne med en tandbørste.', 'da'],
    ['birthday', 'The day you turn one year older.', 'en'],
    ['holiday', 'Many days off in a row.', 'en'],
    ['strawberry', 'A sweet red berry.', 'en']
  ];
  for (const [word, clue, lang] of yes) assert.ok(namesItself({ word, clue, level: '1' }, lang), `${clue} gives away ${word}`);
  const no: [string, string, string][] = [
    ['hand', 'It is at the end of your arm and has five fingers.', 'en'],
    ['shadow', 'It is dark, has your shape and follows you around.', 'en']
  ];
  for (const [word, clue, lang] of no) assert.ok(!namesItself({ word, clue, level: '1' }, lang), `${clue} keeps ${word}`);
});

test('no clue on the lists gives its own answer away', () => {
  for (const lang of WORD_LANGS) {
    for (const d of Object.values(wordData(locales[lang]!, lang))) assert.ok(!namesItself(d, lang), `${lang}: the clue for ${d.word} gives it away: ${d.clue}`);
  }
});

test('no clue on the lists names another word on the same list', () => {
  for (const lang of WORD_LANGS) {
    const data = wordData(locales[lang]!, lang);
    for (const [a, da] of Object.entries(data)) {
      for (const [b, db] of Object.entries(data)) {
        if (a !== b) assert.ok(!names(da.clue, formsOf(db, lang), lang), `${lang}: the clue for ${da.word} names ${db.word}`);
      }
    }
    assert.ok([...giveaways(locales[lang]!, lang).values()].every((l) => !l.length), lang);
  }
});

test('every sheet, every level, both languages: no clue names another word and no word stands inside another', () => {
  for (const { lang, entries } of LANGS) {
    const data = wordData(locales[lang]!, lang);
    for (const level of LEVELS) {
      for (const seed of MANY) {
        const cw = generate(level, seed, entries);
        assert.deepEqual(verify(cw, level, entries), [], `${lang} ${level.key} ${seed}`);
        for (const p of cw.words) {
          for (const q of cw.words) {
            if (p === q) continue;
            const where = `${lang} ${level.key} ${seed}: ${p.word} / ${q.word}`;
            assert.ok(!p.word.includes(q.word), `${where}: a word inside another`);
            assert.ok(!names(data[p.id]!.clue, formsOf(data[q.id]!, lang), lang), `${where}: the clue names the other`);
          }
        }
      }
    }
  }
});

test('the engine keeps apart words on each other\'s avoid list, even when only one side lists it', () => {
  const level = LEVELS[2]!;
  const base = entriesOf(locales.en!, 'en');
  for (const seed of MANY.slice(0, 20)) {
    const cw = generate(level, seed, base);
    const [a, b] = cw.words;
    // A list where the first two words of this sheet clash: they never meet again.
    const entries: Entry[] = base.map((e) => (e.id === a!.id ? { ...e, avoid: [...(e.avoid || []), b!.id] } : e));
    for (const s of MANY.slice(0, 10)) {
      const again = generate(level, s, entries);
      const ids = again.words.map((p) => p.id);
      assert.ok(!(ids.includes(a!.id) && ids.includes(b!.id)), `${a!.word} and ${b!.word} on one sheet`);
      assert.deepEqual(verify(again, level, entries), []);
    }
    // verify catches the pair on the old sheet.
    assert.ok(verify(cw, level, entries).some((m) => m.includes('give each other away')));
  }
});

test('the words that stand inside another never meet', () => {
  const pairs = [['da', 'tand', 'tandbørste'], ['da', 'sommer', 'sommerfugl'], ['da', 'morgen', 'morgenmad'], ['da', 'hånd', 'håndklæde'], ['en', 'tooth', 'toothbrush'], ['en', 'rain', 'train']];
  for (const [lang, x, y] of pairs) {
    const entries = LANGS.find((l) => l.lang === lang)!.entries;
    const a = entries.find((e) => e.word === x!.toLocaleUpperCase(lang))!, b = entries.find((e) => e.word === y!.toLocaleUpperCase(lang))!;
    assert.ok(clash(a, b) && clash(b, a), `${x} / ${y}`);
  }
});
