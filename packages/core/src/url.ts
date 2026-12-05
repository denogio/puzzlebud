// URL state: a link carries the same code as the foot of the sheet, whether
// a print shows the facit, and the language the sheet was made in.
//   #ark=8P7DS0&lang=da   or   #ark=8P7DS0&facit=1&lang=en
// The "ark" name stays as it was, so every link already shared still works.
// Pure functions, so Node can test them; the app reads and writes location.

export interface HashState {
  code: string;
  facit: boolean;
  lang?: string;
}

export function hashFor({ code, facit, lang }: HashState): string {
  return 'ark=' + code + (facit ? '&facit=1' : '') + (lang ? '&lang=' + lang : '');
}

// '#ark=8P7DS0&facit=1&lang=da' or 'ark=...' -> { code: '8P7DS0', facit: true, lang: 'da' }.
// A missing code comes back as '', a missing language not at all.
export function parseHash(hash: string | null | undefined): HashState {
  const p = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  const lang = (p.get('lang') || '').trim().toLowerCase() || undefined;
  const state: HashState = { code: (p.get('ark') || '').trim(), facit: p.get('facit') === '1' };
  if (lang) state.lang = lang;
  return state;
}
