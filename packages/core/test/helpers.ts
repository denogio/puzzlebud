// What the tests share: a canvas that records its calls, a palette, and the
// texts of a tool in each language, read from the same JSON files the build
// puts into the page.

import { translator, FALLBACK_LANG } from '../src/i18n.ts';
import { loadLocales } from '../../../scripts/page.ts';
import type { Ctx, Palette } from '../src/sheet.ts';
import type { Locales, Translate } from '../src/i18n.ts';

export type Call = [string, ...unknown[]];

/**
 * A 2D context that writes every call and every property set to `log`.
 * Text is 10 px a character, unless `width` says otherwise.
 */
export function recorder(width: (text: string) => number = (text) => text.length * 10): { ctx: Ctx; log: Call[] } {
  const log: Call[] = [];
  const ctx = new Proxy({}, {
    get(_, name) {
      if (name === 'measureText') return (text: unknown) => ({ width: width(String(text)) });
      return (...args: unknown[]) => { log.push([String(name), ...args]); };
    },
    set(_, name, value) { log.push(['set', String(name), value]); return true; }
  }) as unknown as Ctx;
  return { ctx, log };
}

/** The strings drawn with fillText, in order. */
export function texts(log: Call[]): string[] {
  return log.filter(([n]) => n === 'fillText').map(([, s]) => String(s));
}

export const PAL: Palette = {
  sheet: '#fff', ink: '#000', muted: '#555', start: '#0aa', route: '#f80',
  solution: '#f00', found: '#ff0', display: 'D', body: 'B'
};

/** Every language of the tool in `dir` (core texts included), and a t() for each. */
export async function toolTexts(dir: string): Promise<{ locales: Locales; t: (lang: string) => Translate }> {
  const locales = await loadLocales(dir);
  return { locales, t: (lang) => translator(lang, locales[lang]!, locales[FALLBACK_LANG]) };
}
