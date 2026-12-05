// Words the filler must never spell on a children's sheet: swearing, crude
// words for the body, sex and the toilet, ethnic, disability and other slurs,
// and violence. Short stems where a stem catches the longer forms; a word
// another stem already catches is left out, and so is a word in both lists.
// The engine checks every list against every sheet, in all eight directions,
// whatever language the words are in: a Danish sheet may not spell an
// English word either. This is data, not text for the child; it is never
// shown. Letters outside ASCII are written as escapes (æ ae, ø oe,
// å aa), so the source stays plain.
//
// Adding a word changes every sheet where one of its candidates spelled it
// (the filler is mended, or another candidate is kept), so a short stem
// changes many sheets. Change the lists before codes are shared, not after.

export const BLOCKED: Record<string, readonly string[]> = {
  da: [
    'lort', 'pis', 'pik', 'r\u00f8v', 'fisse', 'kusse', 'knep', 'luder', 'hore', 'b\u00f8sse', 'neger',
    'idiot', 'satan', 'fanden', 'helvede', 'skid', 'dr\u00e6b', 'mord',
    'patter', 'perker', 'sig\u00f8jner', 'zig\u00f8jner', 'sambo', 'spast',
    '\u00e5ndssvag', 'evnesvag', 'debil', 'kr\u00f8bling', 'tumpe', 'pule', 'pulte', 'diller', 'liderlig',
    'ludder', 'sk\u00f8ge', 'lebbe', 'transe', 'n\u00f8gen', 'prut', 'tisse', 'br\u00e6k', 'k\u00e6lling',
    'm\u00f8gso', 'kraftedeme', 'fandme', 'satme'
  ],
  en: [
    'ass', 'fuck', 'shit', 'dick', 'cock', 'cunt', 'tit', 'fag', 'sex', 'porn', 'crap', 'damn',
    'bitch', 'slut', 'nazi', 'nigg', 'negro', 'kill', 'rape', 'hell', 'nude', 'boob', 'bum', 'wank',
    'penis', 'vagina', 'vulva', 'pussy', 'twat', 'prick', 'dildo', 'jizz', 'cum', 'anal', 'anus', 'boner',
    'horny', 'semen', 'sperm', 'shag', 'bonk', 'arse', 'bollock', 'knob', 'skank', 'hoe', 'perv', 'dyke',
    'homo', 'tranny', 'poo', 'pee', 'turd', 'fart', 'wee', 'puke', 'vomit', 'tard', 'spaz',
    'cripple', 'mong', 'jap', 'chink', 'gook', 'kike', 'spic', 'wop', 'coon', 'paki', 'wog', 'gyp', 'yid',
    'kraut', 'dago', 'wetback', 'redskin', 'honky', 'raghead', 'towelhead', 'bugger', 'wtf',
    'murder', 'stab', 'suicide'
  ]
};

/** Every blocked word of every language, in capitals, for the engine. */
export function blockedWords(): string[] {
  const all = new Set<string>();
  for (const [lang, words] of Object.entries(BLOCKED)) for (const w of words) all.add(w.toLocaleUpperCase(lang));
  return [...all];
}
