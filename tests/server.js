import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const dist = resolve('dist');
const types = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.txt': 'text/plain',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png'
};
createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    const mount = '/mordheim-tracker/';
    if (!path.startsWith(mount)) throw new Error('URL hors du dépôt');
    const file = resolve(dist, decodeURIComponent(path.slice(mount.length)) || 'index.html');
    if (!file.startsWith(dist + sep)) throw new Error('Chemin hors du dépôt');
    const bytes = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(4173, '127.0.0.1');
