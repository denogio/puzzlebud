// The build: every tools/*/tool.json becomes one self-contained HTML file
// that works offline. Builds into a temporary folder, never into dist/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from '../../../scripts/build.ts';
import { root, findTools, externalResources, renderPage, redirectPage, navItems, navHtml, relativeHref } from '../../../scripts/page.ts';

const FIXTURES = new URL('./fixtures/', import.meta.url).pathname;

async function buildInto(toolsDir: string) {
  const out = await mkdtemp(join(tmpdir(), 'puzzlebud-build-'));
  try { return { out, built: await build({ toolsDir, out, log: () => {} }) }; } catch (e) { await rm(out, { recursive: true, force: true }); throw e; }
}

// Where a redirect page sends the browser: its script, run against a fake
// location, and the address a browser without JavaScript goes to.
function follow(html: string, search: string, hash: string): string {
  const script = /<script>([\s\S]*?)<\/script>/.exec(html)![1]!;
  let to = '';
  new Function('location', script)({ search, hash, replace: (url: string) => { to = url; } });
  return to;
}
const noScript = (html: string) => [/url=([^"]+)"/.exec(html)![1], /<a href="([^"]+)"/.exec(html)![1]];

test('an old address adds its language only when the link names none, and keeps the code', () => {
  const da = redirectPage('maze', 'da');
  assert.equal(follow(da, '', ''), '../maze/?lang=da');
  assert.equal(follow(da, '', '#ark=8P7DS0'), '../maze/?lang=da#ark=8P7DS0');
  assert.equal(follow(da, '', '#ark=8P7DS0&facit=1'), '../maze/?lang=da#ark=8P7DS0&facit=1');
  assert.equal(follow(da, '?x=1', '#ark=8P7DS0'), '../maze/?x=1&lang=da#ark=8P7DS0');
  assert.equal(follow(da, '?lang=en', '#ark=8P7DS0'), '../maze/?lang=en#ark=8P7DS0', 'a language in the query wins');
  assert.equal(follow(da, '', '#ark=8P7DS0&lang=en'), '../maze/#ark=8P7DS0&lang=en', 'a language in the hash wins');
  assert.equal(follow(da, '', '#lang=en'), '../maze/#lang=en');
  // Without JavaScript the hash cannot be read, so only the language is kept.
  assert.deepEqual(noScript(da), ['../maze/?lang=da', '../maze/?lang=da']);
  // A redirect without a language changes nothing.
  const plain = redirectPage('maze');
  assert.equal(follow(plain, '', '#ark=8P7DS0'), '../maze/#ark=8P7DS0');
  assert.deepEqual(noScript(plain), ['../maze/', '../maze/']);
  assert.throws(() => redirectPage('maze', "da'; alert(1); '"));
});

test('every tool with a tool.json is found; legacy/ and folders without one are not', async () => {
  const tools = await findTools(join(root, 'tools'));
  // The real tools: the known ones are there, in order, and a new tool does not break this.
  const names = tools.map((d) => d.split('/').at(-1)!);
  for (const id of ['maze', 'word-search']) assert.ok(names.includes(id), `${id} is found`);
  assert.deepEqual(names, [...names].sort(), 'the tools come back sorted');
  assert.ok(!names.includes('legacy'), 'legacy/ is not a tool');
  assert.deepEqual((await findTools(FIXTURES)).map((d) => d.split('/').at(-1)), ['counting']);
});

test('the real tools build into self-contained files with no network resources', async () => {
  const { out, built } = await buildInto(join(root, 'tools'));
  try {
    for (const b of built) {
      const html = await readFile(join(out, `${b.id}.html`), 'utf8');
      assert.deepEqual(externalResources(html), [], `${b.id}: nothing loads from the network`);
      assert.ok(!/<script[^>]+src=/.test(html) && !/<link[^>]+stylesheet/.test(html), `${b.id}: scripts and styles inlined`);
      assert.match(html, /font-family: "Jost";[^}]*url\("data:font\/woff2;base64,/, `${b.id}: Jost built in`);
      assert.match(html, /font-family: "Karla";[^}]*url\("data:font\/woff2;base64,/, `${b.id}: Karla built in`);
      assert.ok(!/^\/\/ tools\/[^/]+\/legacy\//m.test(html) && !html.includes('<title>Eventyr'), 'legacy stays out');
      assert.equal(await readFile(join(out, 'site', b.id, 'index.html'), 'utf8'), html);
      assert.match(html, /<script type="application\/json" id="locales">/, `${b.id}: every language built in`);
      assert.ok(!/\bimport\s+type\b|\binterface\s+\w+\s*\{/.test(html.replace(/<script type="application\/json"[\s\S]*?<\/script>/, '')), `${b.id}: no TypeScript left`);
    }
    await readFile(join(out, 'site', 'index.html'));
    const moved = await readFile(join(out, 'site', 'smutvej', 'index.html'), 'utf8');
    assert.equal(follow(moved, '', '#ark=8P7DS0'), '../maze/?lang=da#ark=8P7DS0', 'the old address /smutvej/ sends people on to /maze/, in Danish');
  } finally { await rm(out, { recursive: true, force: true }); }
});

test('the example tool builds from its definition alone', async () => {
  const { out, built } = await buildInto(FIXTURES);
  try {
    assert.deepEqual(built.map((b) => b.id), ['counting']);
    const html = built[0]!.html;
    assert.match(html, /<title>Counting: count the dots<\/title>/, 'the static page is in English, the fallback');
    assert.match(html, /"Tælleark: tæl prikkerne"/, 'Danish rides along');
    assert.match(html, /id="printBtn"/);
    assert.deepEqual(externalResources(html), []);
  } finally { await rm(out, { recursive: true, force: true }); }
});

test('the dev page links the shared stylesheet and the entry module', async () => {
  const { html } = await renderPage(join(root, 'tools', 'maze'), 'dev');
  assert.match(html, /<link rel="stylesheet" href="\/packages\/core\/ui\/app\.css">/);
  assert.match(html, /<script type="module" src="\.\/src\/app\.ts"><\/script>/);
  assert.ok(!/\{\{\w+\}\}/.test(html), 'every slot filled');
});

test('the offline check catches resources on the network, not text that mentions an address', () => {
  const bad = [
    '<script src="https://cdn.example/x.js"></script>',
    '<link rel="stylesheet" href="http://fonts.example/a.css">',
    '<img src=//example.com/a.png>',
    '<style>@font-face{src:url("https://fonts.gstatic.com/x.woff2")}</style>',
    '<style>@import "https://example.com/a.css";</style>',
    '<script type="module">import { a } from "https://esm.sh/a";</script>',
    '<script>fetch("https://api.example/x")</script>'
  ];
  for (const html of bad) assert.equal(externalResources(html).length, 1, html);
  const fine = [
    '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22%3E">',
    '<p>puzzlebud.hojgaard.workers.dev</p>',
    '<a href="./">Smutvej</a>',
    '<style>src:url("data:font/woff2;base64,AAAA")</style>'
  ];
  for (const html of fine) assert.deepEqual(externalResources(html), [], html);
});

// The nav at the top of every page: built from tools/*/tool.json and each
// tool's own locale files, never from a list written by hand.
test('the nav lists every tool from its tool.json, named from its locales, with relative links', async () => {
  const dirs = await findTools(join(root, 'tools'));
  const items = await navItems(join(root, 'tools'));
  assert.deepEqual(items.map((i) => i.id).sort(), dirs.map((d) => d.split('/').at(-1)).sort(), 'every tool, and only the tools');
  for (const dir of dirs) {
    const tool = JSON.parse(await readFile(join(dir, 'tool.json'), 'utf8')) as { id: string; path?: string };
    const item = items.find((i) => i.id === tool.id)!;
    assert.equal(item.path, tool.path || `/${tool.id}/`);
    for (const lang of ['da', 'en']) {
      const own = JSON.parse(await readFile(join(dir, 'locales', `${lang}.json`), 'utf8')) as { tool: { name: string } };
      assert.equal(item.names[lang], own.tool.name, `${tool.id}: the ${lang} name is the locale's tool.name`);
    }
  }
  assert.equal(items.find((i) => i.id === 'maze')!.names.da, 'Smutvej');
  assert.equal(items.find((i) => i.id === 'word-search')!.path, '/word-search/');

  // On the built maze page: every tool linked relative to /maze/, the maze marked current.
  const { html, locales } = await renderPage(join(root, 'tools', 'maze'), 'build');
  const nav = /<nav class="suite"[\s\S]*?<\/nav>/.exec(html)![0];
  const links = [...nav.matchAll(/<a ([^>]*)>([^<]*)<\/a>/g)].map((m) => ({ attrs: m[1]!, text: m[2]! }));
  assert.equal(links.length, items.length);
  for (const [n, item] of items.entries()) {
    const href = /\bhref="([^"]+)"/.exec(links[n]!.attrs)![1];
    assert.equal(href, item.id === 'maze' ? './' : `..${item.path}`, `${item.id}: a relative link`);
    assert.equal(links[n]!.text, item.names.en, 'the static page is in English');
    assert.equal(/aria-current="page"/.test(links[n]!.attrs), item.id === 'maze', `${item.id}: current only on the maze`);
    for (const lang of ['da', 'en']) assert.equal((locales[lang]!.nav as Record<string, string>)[item.id], item.names[lang], 'the names switch with the language');
  }
  assert.match(nav, /aria-label="Puzzles from PuzzleBud" data-i18n-aria-label="core.nav"/);
  assert.ok(html.indexOf('<nav class="suite"') < html.indexOf('<header class="bar"'), 'the nav is at the top');
  assert.ok(/@media print \{[^@]*body > :not\(\.print-sheet\), \.suite \{ display: none !important; \}/.test(html), 'the nav never prints');
  assert.deepEqual(externalResources(nav), []);
});

test('a new tool folder is in the nav by itself; an example or a hidden tool is not', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'puzzlebud-nav-'));
  try {
    const base = JSON.parse(await readFile(join(FIXTURES, 'counting', 'tool.json'), 'utf8'));
    const add = async (id: string, extra: object) => {
      await mkdir(join(dir, id, 'locales'), { recursive: true });
      for (const lang of ['da', 'en']) await writeFile(join(dir, id, 'locales', `${lang}.json`), await readFile(join(FIXTURES, 'counting', 'locales', `${lang}.json`), 'utf8'));
      await writeFile(join(dir, id, 'tool.json'), JSON.stringify({ ...base, id, path: undefined, ...extra }));
    };
    await add('counting', { status: 'ready' });
    await add('adding', { status: 'ready', nav: { order: 200 } });
    await add('example', {});
    await add('secret', { status: 'ready', nav: { hidden: true } });
    const items = await navItems(dir);
    assert.deepEqual(items.map((i) => [i.id, i.path]), [['counting', '/counting/'], ['adding', '/adding/']], 'sorted by order, then id; path defaults to /<id>/');
    const adding = navHtml(items, { ...base, id: 'adding', path: '/adding/' }, (k) => k, 'da');
    assert.match(adding, /href="\.\.\/counting\/" data-nav-href="\.\.\/counting\/" data-i18n="nav\.counting">Tælleark</);
    assert.match(adding, /href="\.\/" data-nav-href="\.\/" data-i18n="nav\.adding" aria-current="page">Tælleark</, 'the fixture names both tools Tælleark');
    // A page with nothing else to link to has no nav.
    const { built: alone } = await buildInto(FIXTURES).then(async (r) => { await rm(r.out, { recursive: true, force: true }); return r; });
    assert.ok(!alone[0]!.html.includes('<nav class="suite"'));
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('relative links between deployed paths', () => {
  assert.equal(relativeHref('/maze/', '/word-search/'), '../word-search/');
  assert.equal(relativeHref('/maze/', '/crossword/'), '../crossword/');
  assert.equal(relativeHref('/maze/', '/maze/'), './');
  assert.equal(relativeHref('/a/b/', '/c/'), '../../c/');
});
