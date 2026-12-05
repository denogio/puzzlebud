// Words the filler must never spell on a children's sheet: swearing, sex,
// slurs and violence, short stems where a stem catches the longer forms.
// The engine checks every list against every sheet, in all eight directions,
// whatever language the words are in: a Danish sheet may not spell an
// English word either. This is data, not text for the child; it is never
// shown. Letters outside ASCII are written as escapes (æ ae, ø oe,
// å aa), so the source stays plain.
//
// Adding a word changes no existing sheet unless that sheet spelled it.

export const BLOCKED: Record<string, readonly string[]> = {
  da: [
    'lort', 'pis', 'pik', 'r\u00f8v', 'fisse', 'kusse', 'knep', 'luder', 'hore', 'b\u00f8sse', 'neger',
    'nazi', 'idiot', 'fuck', 'porno', 'sex', 'satan', 'fanden', 'helvede', 'skid', 'dr\u00e6b', 'mord', 'patter'
  ],
  en: [
    'ass', 'fuck', 'shit', 'piss', 'dick', 'cock', 'cunt', 'tit', 'fag', 'sex', 'porn', 'crap', 'damn',
    'bitch', 'slut', 'whore', 'nazi', 'nigg', 'negro', 'kill', 'rape', 'hell', 'nude', 'boob', 'bum', 'wank'
  ]
};

/** Every blocked word of every language, in capitals, for the engine. */
export function blockedWords(): string[] {
  const all = new Set<string>();
  for (const [lang, words] of Object.entries(BLOCKED)) for (const w of words) all.add(w.toLocaleUpperCase(lang));
  return [...all];
}
