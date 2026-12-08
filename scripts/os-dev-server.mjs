#!/usr/bin/env node
/* os-dev-server.mjs — serves the site and /api/os locally, for testing Becoming Her OS
   without Vercel or Supabase. Open http://localhost:4173/os/?local=1
   Auth is bypassed (OS_DEV_AUTH=1) and the page keeps data in the browser only. This
   file is not part of the deploy (scripts/ is excluded) and the bypass is ignored on
   Vercel. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.OS_DEV_AUTH = '1';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { default: osApi } = await import('../api/os.js');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };

export function start(port = 4173) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/os') {
      req.query = Object.fromEntries(url.searchParams);
      res.status = (c) => { res.statusCode = c; return res; };
      res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
      return osApi(req, res);
    }
    let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html';
    const file = path.join(root, p);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; return res.end('not found'); }
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream'); res.setHeader('Cache-Control', 'no-store');
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((r) => server.listen(port, () => r(server)));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const s = await start(Number(process.env.PORT) || 4173); console.log('Becoming Her OS dev server: http://localhost:' + s.address().port + '/os/?local=1'); }
