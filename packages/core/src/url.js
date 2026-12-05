// URL state: a link carries the same code as the foot of the sheet, plus
// whether a print shows the facit.  #ark=8P7DS0  or  #ark=8P7DS0&facit=1
// Pure functions, so Node can test them; the app reads and writes location.

export function hashFor({ code, facit }) {
  return 'ark=' + code + (facit ? '&facit=1' : '');
}

// '#ark=8P7DS0&facit=1' or 'ark=...' -> { code: '8P7DS0', facit: true }.
// A missing code comes back as ''.
export function parseHash(hash) {
  const p = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  return { code: (p.get('ark') || '').trim(), facit: p.get('facit') === '1' };
}
