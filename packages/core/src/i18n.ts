// Translation: every text on the screen and on the sheet comes from plain
// JSON files, one shared (packages/core/locales/<lang>.json) and one per tool
// (tools/<id>/locales/<lang>.json). No library: lookups, {placeholders},
// plurals through Intl.PluralRules and numbers through Intl.NumberFormat.
// Pure, so Node can test it; the page builder puts every language into the
// one HTML file (see scripts/page.ts), so the page also works offline.
//
//   const t = translator('da', messages.da, messages.en);
//   t('core.print')                       -> 'Print arket'
//   t('frame.code', { code, lang: 'da' }) -> 'Ark 8P7DS0 · da'
//   t('play.collected', { got: 2, count: 3 })   (a plural: { "one": ..., "other": ... })

export type Plural = { zero?: string; one?: string; two?: string; few?: string; many?: string; other: string };
export interface Messages { [key: string]: string | Messages }
export type Params = Record<string, string | number>;
export type Translate = (key: string, params?: Params) => string;
/** Every language's messages, core and tool merged: { da: {...}, en: {...} }. */
export type Locales = Record<string, Messages>;

/** The language a visitor gets when nothing else matches. */
export const FALLBACK_LANG = 'en';

const PLURAL_KEYS = new Set(['zero', 'one', 'two', 'few', 'many', 'other']);

export function isPlural(v: unknown): v is Plural {
  if (!v || typeof v !== 'object') return false;
  const keys = Object.keys(v);
  return keys.includes('other') && keys.every((k) => PLURAL_KEYS.has(k) && typeof (v as Record<string, unknown>)[k] === 'string');
}

/** 'a.b.c' in nested messages: a string, a plural, or undefined. */
export function lookup(messages: Messages, key: string): string | Plural | undefined {
  let at: string | Messages | undefined = messages;
  for (const part of key.split('.')) {
    if (!at || typeof at !== 'object') return undefined;
    at = at[part];
  }
  if (typeof at === 'string') return at;
  return isPlural(at) ? at : undefined;
}

/**
 * A t(key, params) for one language. A key the language lacks is looked up
 * in `fallback`; a key no language has comes back as the key itself, so a
 * gap shows on screen and the locale tests catch it.
 */
export function translator(lang: string, messages: Messages, fallback?: Messages): Translate {
  const plurals = new Intl.PluralRules(lang);
  const numbers = new Intl.NumberFormat(lang);
  return (key, params = {}) => {
    const entry = lookup(messages, key) ?? (fallback && lookup(fallback, key));
    if (entry === undefined) return key;
    let text: string;
    if (typeof entry === 'string') text = entry;
    else {
      const n = Number(params.count);
      const form = plurals.select(Number.isFinite(n) ? n : 0) as keyof Plural;
      text = entry[form] ?? entry.other;
    }
    return text.replace(/\{(\w+)\}/g, (all, name: string) => {
      const v = params[name];
      if (v === undefined) return all;
      return typeof v === 'number' ? numbers.format(v) : v;
    });
  };
}

export function formatNumber(lang: string, n: number): string {
  return new Intl.NumberFormat(lang).format(n);
}

/**
 * Merges message files into one; the same key twice is an error, so a tool
 * cannot shadow a shared text by accident.
 */
export function mergeMessages(...sources: Messages[]): Messages {
  const out: Messages = {};
  const walk = (into: Messages, from: Messages, path: string) => {
    for (const [k, v] of Object.entries(from)) {
      const here = path ? `${path}.${k}` : k;
      const had = into[k];
      if (had === undefined) into[k] = typeof v === 'string' ? v : walk({}, v, here);
      else if (typeof had === 'object' && typeof v === 'object' && !isPlural(had) && !isPlural(v)) walk(had, v, here);
      else throw new Error(`messages: "${here}" is defined twice`);
    }
    return into;
  };
  for (const s of sources) walk(out, s, '');
  return out;
}

/** Every key in a message tree, plurals as one key: ['core.print', ...]. */
export function messageKeys(messages: Messages, path = ''): string[] {
  const out: string[] = [];
  for (const [k, v] of Object.entries(messages)) {
    const here = path ? `${path}.${k}` : k;
    if (typeof v === 'string' || isPlural(v)) out.push(here);
    else out.push(...messageKeys(v, here));
  }
  return out;
}

/**
 * Which language a page opens in: ?lang= in the address, or lang= in the
 * hash (#ark=...&lang=da, which wins, because the page writes it), else the
 * first of the browser's languages the page has, else English.
 */
export function pickLang({ search = '', hash = '', languages = [], supported }: {
  search?: string; hash?: string; languages?: readonly string[]; supported: readonly string[];
}): string {
  const has = (l: string | null | undefined) => (l ? supported.find((s) => s === l.toLowerCase().split(/[-_]/)[0]) : undefined);
  const fromHash = has(new URLSearchParams(hash.replace(/^#/, '')).get('lang'));
  if (fromHash) return fromHash;
  const fromQuery = has(new URLSearchParams(search.replace(/^\?/, '')).get('lang'));
  if (fromQuery) return fromQuery;
  for (const l of languages) {
    const found = has(l);
    if (found) return found;
  }
  return supported.includes(FALLBACK_LANG) ? FALLBACK_LANG : supported[0] ?? FALLBACK_LANG;
}
