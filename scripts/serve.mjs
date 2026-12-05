// A tiny static server for development: serves the repository root so the
// tools' ES modules load as they are, with no build step. A tool's directory
// (any folder with a tool.json) gets the shared page from packages/core/ui.
//   npm run dev            -> http://localhost:5173/tools/smutvej/
//   PORT=8080 npm run dev

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPage } from './page.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.env.PORT || 5173);
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf', '.md': 'text/plain; charset=utf-8'
};

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/') { res.writeHead(302, { location: '/tools/smutvej/' }); return res.end(); }
  let file = normalize(join(root, decodeURIComponent(url.pathname)));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  try {
    if ((await stat(file)).isDirectory()) {
      if (!url.pathname.endsWith('/')) { res.writeHead(301, { location: url.pathname + '/' }); return res.end(); }
      const isTool = await stat(join(file, 'tool.json')).then(() => true, () => false);
      if (isTool) {
        const { html } = await renderPage(file, 'dev');
        res.writeHead(200, { 'content-type': types['.html'], 'cache-control': 'no-store' });
        return res.end(html);
      }
      file = join(file, 'index.html');
    }
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Ikke fundet');
  }
}).listen(port, () => console.log(`PuzzleBud dev: http://localhost:${port}/tools/smutvej/`));
