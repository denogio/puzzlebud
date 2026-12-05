// One tool's page, from packages/core/ui/page.html and the tool's tool.json.
// The dev server links the stylesheet and the entry module; the build
// inlines everything (modules, CSS, fonts) into one self-contained file.

import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname, join, relative, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const CORE_UI = join(root, 'packages', 'core', 'ui');

const IMPORT = /^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?\s*$/gm;
const EXPORT_DECL = /^export\s+(const|let|function|class|async\s+function)\s+([A-Za-z_$][\w$]*)/gm;
const EXPORT_MULTI = /^export\s+const\s+([A-Za-z_$][\w$]*\s*=\s*[^,;]+(?:,\s*[A-Za-z_$][\w$]*\s*=\s*[^,;]+)*);/gm;
const EXPORT_LIST = /^export\s*\{([^}]*)\}\s*;?\s*$/gm;

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Every directory under `dir` with a tool.json, sorted by name.
export async function findTools(dir = join(root, 'tools')) {
  const out = [];
  for (const d of await readdir(dir, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const file = join(dir, d.name, 'tool.json');
    try { await stat(file); } catch { continue; }
    out.push(join(dir, d.name));
  }
  return out.sort();
}

export async function readTool(dir) {
  const tool = JSON.parse(await readFile(join(dir, 'tool.json'), 'utf8'));
  for (const key of ['key', 'name', 'page']) if (!tool[key]) throw new Error(`${relative(root, dir)}/tool.json: missing "${key}"`);
  tool.entry ||= 'src/app.js';
  return tool;
}

// Walks the import graph from the entry, depth first, so every module lands
// after the modules it needs, each wrapped in its own scope.
export async function bundle(entry) {
  const order = [];
  const seen = new Map();
  let n = 0;
  async function visit(file) {
    if (seen.has(file)) return seen.get(file);
    const id = `__m${n++}`;
    seen.set(file, id);
    const src = await readFile(file, 'utf8');
    const deps = [];
    for (const m of src.matchAll(IMPORT)) {
      if (!m[2].startsWith('.')) throw new Error(`${relative(root, file)}: only relative imports can be bundled (${m[2]})`);
      deps.push({ names: m[1].trim(), id: await visit(resolve(dirname(file), m[2])) });
    }
    order.push({ file, id, src, deps });
    return id;
  }
  await visit(entry);

  return order.map(({ file, id, src, deps }) => {
    const names = [];
    let body = src.replace(IMPORT, '');
    body = body.replace(EXPORT_LIST, (all, list) => {
      for (const part of list.split(',')) if (part.trim()) names.push(part.trim());
      return '';
    });
    body = body.replace(EXPORT_MULTI, (all, list) => {
      for (const part of list.split(',')) names.push(part.split('=')[0].trim());
      return `const ${list};`;
    });
    body = body.replace(EXPORT_DECL, (all, kind, name) => { names.push(name); return `${kind} ${name}`; });
    if (/^export\s/m.test(body) || /^import\s/m.test(body)) throw new Error(`${relative(root, file)}: an import or export form the build does not know`);
    const head = deps.map((d) => `const { ${d.names} } = ${d.id};`).join('\n');
    return `// ${relative(root, file)}\nconst ${id} = (() => {\n${head}\n${body}\nreturn { ${[...new Set(names)].join(', ')} };\n})();`;
  }).join('\n\n');
}

const MIME = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp' };

// Inlines a stylesheet, the stylesheets it @imports (in order) and the files
// its url()s name, as data URLs.
export async function inlineCss(file) {
  const src = await readFile(file, 'utf8');
  const parts = [];
  let rest = src;
  for (const m of src.matchAll(/@import\s+url\(["']?([^"')]+)["']?\)\s*;\s*\n?/g)) {
    parts.push(await inlineCss(resolve(dirname(file), m[1])));
    rest = rest.replace(m[0], '');
  }
  const urls = [...rest.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)];
  for (const m of urls) {
    const ref = m[1];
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

// Renders the page. mode 'dev': links, for the dev server at /<tool dir>/.
// mode 'build': one self-contained file.
export async function renderPage(dir, mode = 'build') {
  const tool = await readTool(dir);
  const p = tool.page;
  let toolCss = null;
  try { await stat(join(dir, 'styles.css')); toolCss = join(dir, 'styles.css'); } catch { /* the shared look is enough */ }

  let styles, script;
  if (mode === 'dev') {
    const href = (file) => '/' + relative(root, file).split('\\').join('/');
    styles = [`<link rel="stylesheet" href="${href(join(CORE_UI, 'app.css'))}">`, toolCss && `<link rel="stylesheet" href="./styles.css">`].filter(Boolean).join('\n  ');
    script = `<script type="module" src="./${tool.entry}"></script>`;
  } else {
    const css = [await inlineCss(join(CORE_UI, 'app.css')), toolCss && await inlineCss(toolCss)].filter(Boolean).join('\n');
    const js = await bundle(join(dir, tool.entry));
    styles = `<style>\n${css.replaceAll('</style', '<\\/style')}\n</style>`;
    script = `<script type="module">\n${js.replaceAll('</script', '<\\/script')}\n</script>`;
  }

  const values = {
    title: p.title, description: p.description || tool.summary || '', icon: p.icon || 'data:,',
    name: tool.name, tagline: p.tagline || '', sheetName: p.sheetName || 'Arket',
    newLabel: p.newLabel || 'Nyt ark', intro: p.intro || '',
    canvasLabel: p.canvasLabel || p.sheetName || 'Arket',
    noscript: p.noscript || `${tool.name} tegner arkene i browseren. Slå JavaScript til for at lave et ark.`
  };
  let html = await readFile(join(CORE_UI, 'page.html'), 'utf8');
  html = html.replace(/\{\{(\w+)\}\}/g, (all, key) => {
    if (key === 'styles') return styles;
    if (key === 'script') return script;
    if (!(key in values)) throw new Error(`page.html: unknown slot ${key}`);
    return esc(values[key]);
  });
  return { tool, html };
}

// Resource references that leave the file: src/href/url()/@import/import
// pointing at http(s) or a protocol-relative address. Plain text that merely
// mentions an address (an SVG namespace, the site name) is not a resource.
export function externalResources(html) {
  const patterns = [
    /\b(?:src|href|srcset|action|poster|data|formaction)\s*=\s*["']?\s*((?:https?:)?\/\/[^"'\s>]+)/gi,
    /url\(\s*["']?\s*((?:https?:)?\/\/[^"')\s]+)/gi,
    /@import\s+["']((?:https?:)?\/\/[^"']+)/gi,
    /\bimport\s*(?:[\w$*{}\s,]+from\s*)?["']((?:https?:)?\/\/[^"']+)["']/g,
    /\bimport\(\s*["']((?:https?:)?\/\/[^"']+)/g,
    /\bfetch\(\s*["'`]((?:https?:)?\/\/[^"'`]+)/g
  ];
  const found = new Set();
  for (const re of patterns) for (const m of html.matchAll(re)) found.add(m[1]);
  return [...found];
}
