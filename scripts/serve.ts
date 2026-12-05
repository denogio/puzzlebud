// A tiny static server for development: serves the repository root so the
// tools' modules load as they are, with no build step. TypeScript files go
// out with their types stripped by Node. A tool's directory (any folder with
// a tool.json) gets the shared page from packages/core/ui.
//   npm run dev            -> http://localhost:5173/tools/maze/
//   PORT=8080 npm run dev

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { renderPage, readModule, root } from './page.ts';

const port = Number(process.env.PORT || 5173);
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.ts': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf', '.md': 'text/plain; charset=utf-8'
};

createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  if (url.pathname === '/') { res.writeHead(302, { location: '/tools/maze/' }); return res.end(); }
  let file = normalize(join(root, decodeURIComponent(url.pathname)));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  try {
    if ((await stat(file)).isDirectory()) {
      if (!url.pathname.endsWith('/')) { res.writeHead(301, { location: url.pathname + '/' }); return res.end(); }
      const isTool = await stat(join(file, 'tool.json')).then(() => true, () => false);
      if (isTool) {
        const { html } = await renderPage(file, 'dev');
        res.writeHead(200, { 'content-type': types['.html']!, 'cache-control': 'no-store' });
        return res.end(html);
      }
      file = join(file, 'index.html');
    }
    const body = extname(file) === '.ts' ? await readModule(file) : await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch (e) {
    const missing = (e as { code?: string }).code === 'ENOENT';
    res.writeHead(missing ? 404 : 500, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(missing ? 'Not found' : String((e as Error).message));
  }
}).listen(port, () => console.log(`PuzzleBud dev: http://localhost:${port}/tools/maze/`));
