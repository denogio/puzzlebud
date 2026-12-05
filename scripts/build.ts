// Builds every tool (every tools/*/tool.json) into one self-contained HTML
// file: the shared page from packages/core/ui, the tool's TypeScript modules
// with their types stripped by Node (module.stripTypeScriptTypes), wrapped in
// scopes and inlined, every language's texts, the CSS, the design system and
// the fonts inlined. The files work opened straight from disk, offline, and
// are the site Cloudflare serves. The build fails if a file still points at a
// resource on the network.
//   npm run build   -> dist/<id>.html and dist/site/ (index.html, <id>/index.html)

import { writeFile, mkdir, rm, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { root, findTools, renderPage, externalResources, redirectPage } from './page.ts';

export interface Built { id: string; file: string; html: string }

// Builds the tools found in `toolsDir` into `out`.
export async function build({ toolsDir = join(root, 'tools'), out = join(root, 'dist'), log = console.log as (line: string) => void } = {}): Promise<Built[]> {
  const site = join(out, 'site');
  await rm(out, { recursive: true, force: true });
  await mkdir(site, { recursive: true });
  const dirs = await findTools(toolsDir);
  if (!dirs.length) throw new Error(`no tools/*/tool.json in ${relative(root, toolsDir) || '.'}`);
  const built: Built[] = [];
  for (const dir of dirs) {
    const { tool, html } = await renderPage(dir, 'build');
    const external = externalResources(html);
    if (external.length) throw new Error(`${tool.id}: the page loads from the network: ${external.join(', ')}`);
    const file = join(out, `${tool.id}.html`);
    await writeFile(file, html);
    await mkdir(join(site, tool.id), { recursive: true });
    await writeFile(join(site, tool.id, 'index.html'), html);
    for (const old of tool.redirectFrom || []) {
      await mkdir(join(site, old.path), { recursive: true });
      await writeFile(join(site, old.path, 'index.html'), redirectPage(tool.id, old.lang));
    }
    log(`built ${tool.id}: ${relative(root, file)} (${(html.length / 1024).toFixed(0)} kB)`);
    built.push({ id: tool.id, file, html });
  }
  // Until the website exists, the front page is the maze (or the first tool).
  const front = built.find((b) => b.id === 'maze') || built[0]!;
  await writeFile(join(site, 'index.html'), await readFile(front.file));
  log(`site: ${relative(root, site)}/`);
  return built;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  build().catch((err: Error) => { console.error(err.message); process.exit(1); });
}
