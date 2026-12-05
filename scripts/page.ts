// One tool's page, from packages/core/ui/page.html, the tool's tool.json and
// the texts in packages/core/locales and tools/<id>/locales. The dev server
// links the stylesheet and the entry module; the build strips the types with
// Node's own module.stripTypeScriptTypes and inlines everything (modules,
// CSS, fonts, every language) into one self-contained file.

import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname, join, relative, resolve, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripTypeScriptTypes } from 'node:module';
import { FALLBACK_LANG, mergeMessages, messageKeys, translator } from '../packages/core/src/i18n.ts';
import type { Locales, Messages, Translate } from '../packages/core/src/i18n.ts';

export const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const CORE = join(root, 'packages', 'core');
const CORE_UI = join(CORE, 'ui');

/** tools/<id>/tool.json: what the tool is. Its words are in its locales. */
export interface ToolInfo {
  /** neutral English id: the folder, the URL /<id>/, the file names */
  id: string;
  type: string;
  levels: string[];
  formats: string[];
  facit: boolean;
  path: string;
  status: string;
  entry: string;
  /**
   * Old URL folders that forward to this tool. `lang` is the language the
   * old links were in; it is added when the link does not name one.
   * E.g. [{ "path": "smutvej", "lang": "da" }]
   */
  redirectFrom?: Redirect[];
  page?: { icon?: string };
  /**
   * The links to the other tools at the top of every page. Optional: a tool
   * without it is listed, sorted by id. `order` puts it earlier (lower) or
   * later; `hidden: true` leaves it out (it still shows the list itself).
   * Default: { "order": 100, "hidden": false }, and hidden for "status": "example".
   */
  nav?: { order?: number; hidden?: boolean };
}

/** One link at the top of the page: a tool, where it lives, its name in every language. */
export interface NavItem { id: string; path: string; order: number; names: Record<string, string> }

export interface Redirect { path: string; lang?: string }

/** Texts every tool's locale files must have; the page is made from them. */
export const REQUIRED_KEYS = ['tool.name', 'page.title', 'page.description', 'page.tagline', 'page.sheetName', 'page.newSheet', 'page.canvasLabel'];

const IMPORT = /^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?\s*$/gm;
const EXPORT_DECL = /^export\s+(const|let|function|class|async\s+function)\s+([A-Za-z_$][\w$]*)/gm;
const EXPORT_MULTI = /^export\s+const\s+([A-Za-z_$][\w$]*\s*=\s*[^,;]+(?:,\s*[A-Za-z_$][\w$]*\s*=\s*[^,;]+)*);/gm;
const EXPORT_LIST = /^export\s*\{([^}]*)\}\s*;?\s*$/gm;

const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Every directory under `dir` with a tool.json, sorted by name.
export async function findTools(dir = join(root, 'tools')): Promise<string[]> {
  const out: string[] = [];
  for (const d of await readdir(dir, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const file = join(dir, d.name, 'tool.json');
    try { await stat(file); } catch { continue; }
    out.push(join(dir, d.name));
  }
  return out.sort();
}

export async function readTool(dir: string): Promise<ToolInfo> {
  const tool = JSON.parse(await readFile(join(dir, 'tool.json'), 'utf8')) as ToolInfo;
  const where = `${relative(root, dir)}/tool.json`;
  if (!tool.id) throw new Error(`${where}: missing "id"`);
  if (!/^[a-z][a-z0-9-]*$/.test(tool.id)) throw new Error(`${where}: the id is a lowercase English word or words with dashes`);
  if (tool.id !== basename(dir)) throw new Error(`${where}: the id "${tool.id}" must be the folder's name`);
  tool.entry ||= 'src/app.ts';
  tool.path ||= `/${tool.id}/`;
  if (!/^\/([a-z0-9-]+\/)+$/.test(tool.path)) throw new Error(`${where}: "path" is like "/${tool.id}/"`);
  return tool;
}

async function readJson(file: string): Promise<Messages | null> {
  try { return JSON.parse(await readFile(file, 'utf8')) as Messages; } catch (e) {
    if ((e as { code?: string }).code === 'ENOENT') return null;
    throw new Error(`${relative(root, file)}: ${(e as Error).message}`);
  }
}

/**
 * Every language the page speaks: packages/core/locales/<lang>.json merged
 * with tools/<id>/locales/<lang>.json. Both must have the same languages,
 * every language the same keys, and the keys the page is made from.
 */
export async function loadLocales(dir: string): Promise<Locales> {
  const langs = (await readdir(join(CORE, 'locales'))).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
  const toolLangs = (await readdir(join(dir, 'locales')).catch(() => [] as string[])).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
  const where = relative(root, dir);
  if (langs.join() !== toolLangs.join()) throw new Error(`${where}/locales: has ${toolLangs.join(', ') || 'nothing'}, the shared texts have ${langs.join(', ')}`);
  const out: Locales = {};
  for (const lang of langs) {
    const core = await readJson(join(CORE, 'locales', `${lang}.json`));
    const own = await readJson(join(dir, 'locales', `${lang}.json`));
    try { out[lang] = mergeMessages(core!, own!); } catch (e) { throw new Error(`${where}/locales/${lang}.json: ${(e as Error).message}`); }
  }
  const keys = (lang: string) => new Set(messageKeys(out[lang]!));
  const first = keys(langs[0]!);
  for (const lang of langs) {
    const have = keys(lang);
    const missing = [...REQUIRED_KEYS, ...first].filter((k) => !have.has(k));
    const extra = [...have].filter((k) => !first.has(k));
    if (missing.length) throw new Error(`${where}/locales/${lang}.json: missing ${missing.join(', ')}`);
    if (extra.length) throw new Error(`${where}/locales/${langs[0]}.json: missing ${extra.join(', ')} (found in ${lang})`);
  }
  if (!langs.includes(FALLBACK_LANG)) throw new Error(`the shared texts need ${FALLBACK_LANG}.json`);
  return out;
}

/**
 * The tools the top of every page links to: every tools/*\/tool.json in
 * `toolsDir`, its deployed path and its name (tool.name) in each language,
 * read from its own locale files. Nothing here is written by hand: a new
 * tool folder is listed by the next build.
 */
export async function navItems(toolsDir: string): Promise<NavItem[]> {
  const items: NavItem[] = [];
  for (const dir of await findTools(toolsDir)) {
    const tool = await readTool(dir);
    if (tool.nav?.hidden ?? tool.status === 'example') continue;
    const locales = await loadLocales(dir);
    const names = Object.fromEntries(Object.entries(locales).map(([lang, m]) => [lang, translator(lang, m)('tool.name')]));
    items.push({ id: tool.id, path: tool.path, order: tool.nav?.order ?? 100, names });
  }
  return items.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

/** A link from one deployed path to another, relative: /maze/ -> /word-search/ is ../word-search/. */
export function relativeHref(from: string, to: string): string {
  if (from === to) return './';
  return '../'.repeat(from.split('/').filter(Boolean).length) + to.replace(/^\//, '');
}

/**
 * The nav at the top: the tools as a list of links, the current one marked
 * aria-current="page". Its texts are in `t`'s language; data-i18n lets the
 * page switch them with the language, and data-nav-href is the plain link
 * the page adds ?lang= to. Empty when there is nothing else to link to.
 */
export function navHtml(items: NavItem[], current: ToolInfo, t: Translate, lang: string): string {
  if (!items.some((i) => i.id !== current.id)) return '';
  const links = items.map((i) => {
    const href = relativeHref(current.path, i.path);
    const attrs: Record<string, string> = { class: 'suite__link', href, 'data-nav-href': href, ['data-i18n']: `nav.${i.id}` };
    if (i.id === current.id) attrs['aria-current'] = 'page';
    return `\n        <li><a${Object.entries(attrs).map(([k, v]) => ` ${k}="${esc(v)}"`).join('')}>${esc(i.names[lang] ?? i.names[FALLBACK_LANG] ?? i.id)}</a></li>`;
  }).join('');
  return `<nav class="suite" aria-label="${esc(t('core.nav'))}" data-i18n-aria-label="core.nav">
    <div class="suite__inner container">
      <ul class="suite__list">${links}
      </ul>
    </div>
  </nav>`;
}

/** A module's source as JavaScript: TypeScript with its types stripped by Node. */
export async function readModule(file: string): Promise<string> {
  const src = await readFile(file, 'utf8');
  return file.endsWith('.ts') ? stripTypeScriptTypes(src, { mode: 'strip' }) : src;
}

// Walks the import graph from the entry, depth first, so every module lands
// after the modules it needs, each wrapped in its own scope.
export async function bundle(entry: string): Promise<string> {
  interface Mod { file: string; id: string; src: string; deps: { names: string; id: string }[] }
  const order: Mod[] = [];
  const seen = new Map<string, string>();
  let n = 0;
  async function visit(file: string): Promise<string> {
    const known = seen.get(file);
    if (known) return known;
    const id = `__m${n++}`;
    seen.set(file, id);
    const src = await readModule(file);
    const deps: Mod['deps'] = [];
    for (const m of src.matchAll(IMPORT)) {
      const from = m[2]!;
      if (!from.startsWith('.')) throw new Error(`${relative(root, file)}: only relative imports can be bundled (${from})`);
      deps.push({ names: m[1]!.trim(), id: await visit(resolve(dirname(file), from)) });
    }
    order.push({ file, id, src, deps });
    return id;
  }
  await visit(entry);

  return order.map(({ file, id, src, deps }) => {
    const names: string[] = [];
    let body = src.replace(IMPORT, '');
    body = body.replace(EXPORT_LIST, (all, list: string) => {
      for (const part of list.split(',')) if (part.trim()) names.push(part.trim());
      return '';
    });
    body = body.replace(EXPORT_MULTI, (all, list: string) => {
      for (const part of list.split(',')) names.push(part.split('=')[0]!.trim());
      return `const ${list};`;
    });
    body = body.replace(EXPORT_DECL, (all, kind: string, name: string) => { names.push(name); return `${kind} ${name}`; });
    if (/^export\s/m.test(body) || /^import\s/m.test(body)) throw new Error(`${relative(root, file)}: an import or export form the build does not know`);
    const head = deps.map((d) => `const { ${d.names} } = ${d.id};`).join('\n');
    return `// ${relative(root, file)}\nconst ${id} = (() => {\n${head}\n${body}\nreturn { ${[...new Set(names)].join(', ')} };\n})();`;
  }).join('\n\n');
}

const MIME: Record<string, string> = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp' };

// Inlines a stylesheet, the stylesheets it @imports (in order) and the files
// its url()s name, as data URLs.
export async function inlineCss(file: string): Promise<string> {
  const src = await readFile(file, 'utf8');
  const parts: string[] = [];
  let rest = src;
  for (const m of src.matchAll(/@import\s+url\(["']?([^"')]+)["']?\)\s*;\s*\n?/g)) {
    parts.push(await inlineCss(resolve(dirname(file), m[1]!)));
    rest = rest.replace(m[0], '');
  }
  const urls = [...rest.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)];
  for (const m of urls) {
    const ref = m[1]!;
    if (ref.startsWith('data:')) continue;
    if (/^([a-z]+:)?\/\//i.test(ref)) throw new Error(`${relative(root, file)}: external url ${ref}`);
    const asset = resolve(dirname(file), ref);
    const type = MIME[extname(asset)];
    if (!type) throw new Error(`${relative(root, file)}: cannot inline ${ref}`);
    const data = (await readFile(asset)).toString('base64');
    rest = rest.replace(m[0], `url("data:${type};base64,${data}")`);
  }
  return [...parts, rest].join('\n');
}

/** JSON that is safe inside a <script> element. */
export function scriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

// Renders the page. mode 'dev': links, for the dev server at /<tool dir>/.
// mode 'build': one self-contained file. The HTML is written in English (the
// fallback); the page switches to the visitor's language as it starts.
export async function renderPage(dir: string, mode: 'dev' | 'build' = 'build'): Promise<{ tool: ToolInfo; html: string; locales: Locales }> {
  const tool = await readTool(dir);
  const locales = await loadLocales(dir);
  // The other tools' names ride along as nav.<id>, so the language picker
  // switches them like every other text.
  const nav = await navItems(dirname(dir));
  for (const lang of Object.keys(locales)) locales[lang]!.nav = Object.fromEntries(nav.map((i) => [i.id, i.names[lang] ?? i.names[FALLBACK_LANG] ?? i.id]));
  const langs = Object.keys(locales);
  const T = Object.fromEntries(langs.map((l) => [l, translator(l, locales[l]!)]));
  const t = T[FALLBACK_LANG]!;
  const name = t('tool.name');

  let toolCss: string | null = null;
  try { await stat(join(dir, 'styles.css')); toolCss = join(dir, 'styles.css'); } catch { /* the shared look is enough */ }

  let styles: string, script: string;
  if (mode === 'dev') {
    const href = (file: string) => '/' + relative(root, file).split('\\').join('/');
    styles = [`<link rel="stylesheet" href="${href(join(CORE_UI, 'app.css'))}">`, toolCss && `<link rel="stylesheet" href="./styles.css">`].filter(Boolean).join('\n  ');
    script = `<script type="module" src="./${tool.entry}"></script>`;
  } else {
    const css = [await inlineCss(join(CORE_UI, 'app.css')), toolCss && await inlineCss(toolCss)].filter(Boolean).join('\n');
    const js = await bundle(join(dir, tool.entry));
    styles = `<style>\n${css.replaceAll('</style', '<\\/style')}\n</style>`;
    script = `<script type="module">\n${js.replaceAll('</script', '<\\/script')}\n</script>`;
  }

  const raw: Record<string, string> = {
    styles, script,
    nav: navHtml(nav, tool, t, FALLBACK_LANG),
    locales: scriptJson(locales),
    languages: langs.map((l) => `<option value="${esc(l)}" lang="${esc(l)}">${esc(T[l]!('language.name'))}</option>`).join(''),
    noscript: langs.map((l) => `<span lang="${esc(l)}">${esc(T[l]!('core.noscript', { name: T[l]!('tool.name') }))}</span>`).join(' ')
  };
  const values: Record<string, string> = { lang: FALLBACK_LANG, icon: tool.page?.icon || 'data:,' };
  let html = await readFile(join(CORE_UI, 'page.html'), 'utf8');
  html = html.replace(/\{\{(t:)?([\w.]+)\}\}/g, (all, isText: string | undefined, key: string) => {
    if (isText) return esc(t(key, { name }));
    if (key in raw) return raw[key]!;
    if (!(key in values)) throw new Error(`page.html: unknown slot ${key}`);
    return esc(values[key]);
  });
  return { tool, html, locales };
}

// A page that forwards an old address (/smutvej/) to the tool's own
// (/maze/). The script keeps the query and the hash (#ark=CODE), and adds
// the old links' language when the link names none: old Smutvej links were
// Danish. Without JavaScript only the language can be kept: the hash never
// reaches the server, and a meta refresh or a link cannot read it. A host
// redirect (HTTP 301) would keep it, since browsers carry the hash over.
export function redirectPage(to: string, lang?: string): string {
  if (!/^[a-z][a-z0-9-]*$/.test(to)) throw new Error(`redirect: bad tool id ${to}`);
  if (lang !== undefined && !/^[a-z]{2,3}$/.test(lang)) throw new Error(`redirect: bad language ${lang}`);
  const plain = `../${to}/${lang ? `?lang=${lang}` : ''}`;
  return `<!doctype html>
<html${lang ? ` lang="${lang}"` : ''}><head><meta charset="utf-8"><title>${esc(to)}</title>
<meta http-equiv="refresh" content="0; url=${esc(plain)}">
<link rel="canonical" href="../${esc(to)}/">
<script>var s = location.search, h = location.hash, l = '${lang || ''}';
if (l && !/[?&#]lang=/.test(s + h)) s += (s ? '&' : '?') + 'lang=' + l;
location.replace('../${to}/' + s + h);</script>
</head><body><p><a href="${esc(plain)}">${esc(to)}</a></p></body></html>
`;
}

// Resource references that leave the file: src/href/url()/@import/import
// pointing at http(s) or a protocol-relative address. Plain text that merely
// mentions an address (an SVG namespace, the site name) is not a resource.
export function externalResources(html: string): string[] {
  const patterns = [
    /\b(?:src|href|srcset|action|poster|data|formaction)\s*=\s*["']?\s*((?:https?:)?\/\/[^"'\s>]+)/gi,
    /url\(\s*["']?\s*((?:https?:)?\/\/[^"')\s]+)/gi,
    /@import\s+["']((?:https?:)?\/\/[^"']+)/gi,
    /\bimport\s*(?:[\w$*{}\s,]+from\s*)?["']((?:https?:)?\/\/[^"']+)["']/g,
    /\bimport\(\s*["']((?:https?:)?\/\/[^"']+)/g,
    /\bfetch\(\s*["'`]((?:https?:)?\/\/[^"'`]+)/g
  ];
  const found = new Set<string>();
  for (const re of patterns) for (const m of html.matchAll(re)) found.add(m[1]!);
  return [...found];
}
