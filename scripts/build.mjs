// Builds every tool into one self-contained HTML file: its ES modules wrapped
// in scopes and inlined, its CSS and the design system inlined. The files work
// opened straight from disk and are the site Cloudflare serves.
//   npm run build   -> dist/<tool>.html and dist/site/ (index.html, <tool>/index.html)

import { readFile, writeFile, mkdir, rm, readdir } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const dist = join(root, 'dist');
const site = join(dist, 'site');

const IMPORT = /^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?\s*$/gm;
const EXPORT_DECL = /^export\s+(const|let|function|class)\s+([A-Za-z_$][\w$]*)/gm;
const EXPORT_MULTI = /^export\s+const\s+([A-Za-z_$][\w$]*\s*=\s*[^,;]+(?:,\s*[A-Za-z_$][\w$]*\s*=\s*[^,;]+)*);/gm;

// Walks the import graph from the entry, depth first, so every module lands
// after the modules it needs.
async function bundle(entry) {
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
      deps.push({ names: m[1].trim(), id: await visit(resolve(dirname(file), m[2])) });
    }
    order.push({ file, id, src, deps });
    return id;
  }
  await visit(entry);

  return order.map(({ file, id, src, deps }) => {
    const names = [];
    let body = src.replace(IMPORT, '');
    body = body.replace(EXPORT_MULTI, (all, list) => {
      for (const part of list.split(',')) names.push(part.split('=')[0].trim());
      return `const ${list};`;
    });
    body = body.replace(EXPORT_DECL, (all, kind, name) => { names.push(name); return `${kind} ${name}`; });
    if (/^export\s/m.test(body)) throw new Error(`${relative(root, file)}: an export form the build does not know`);
    const head = deps.map((d) => `const { ${d.names} } = ${d.id};`).join('\n');
    return `// ${relative(root, file)}\nconst ${id} = (() => {\n${head}\n${body}\nreturn { ${[...new Set(names)].join(', ')} };\n})();`;
  }).join('\n\n');
}

// Inlines a stylesheet and the stylesheets it @imports, in order.
async function inlineCss(file) {
  const src = await readFile(file, 'utf8');
  const parts = [];
  let rest = src;
  for (const m of src.matchAll(/@import\s+url\(["']?([^"')]+)["']?\)\s*;\s*\n?/g)) {
    parts.push(await inlineCss(resolve(dirname(file), m[1])));
    rest = rest.replace(m[0], '');
  }
  return [...parts, rest].join('\n');
}

async function buildTool(name) {
  const dir = join(root, 'tools', name);
  let html = await readFile(join(dir, 'index.html'), 'utf8');
  const css = await inlineCss(join(dir, 'styles.css'));
  const js = await bundle(join(dir, 'src', 'app.js'));
  html = html.replace(/<link rel="stylesheet" href="\.\/styles\.css">/, () => `<style>\n${css}\n</style>`);
  html = html.replace(/<script type="module" src="\.\/src\/app\.js"><\/script>/, () => `<script type="module">\n${js.replaceAll('</script', '<\\/script')}\n</script>`);
  if (html.includes('./styles.css') || html.includes('./src/app.js')) throw new Error(`${name}: could not inline the page`);
  return html;
}

await rm(dist, { recursive: true, force: true });
await mkdir(site, { recursive: true });
const tools = (await readdir(join(root, 'tools'), { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
for (const name of tools) {
  const html = await buildTool(name);
  await writeFile(join(dist, `${name}.html`), html);
  await mkdir(join(site, name), { recursive: true });
  await writeFile(join(site, name, 'index.html'), html);
  console.log(`built ${name}: dist/${name}.html (${(html.length / 1024).toFixed(0)} kB)`);
}
// Until the website exists, the front page is Smutvej.
await writeFile(join(site, 'index.html'), await readFile(join(dist, 'smutvej.html')));
console.log('site: dist/site/');
