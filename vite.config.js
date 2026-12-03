import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'cache-application',
    async generateBundle(_, bundle) {
      const entries = await readdir('public', { recursive: true, withFileTypes: true });
      const publicFiles = entries.filter(entry => entry.isFile())
        .map(entry => entry.parentPath.replace(/^public\/?/, '') + '/' + entry.name)
        .map(path => path.replace(/^\//, '')).sort();
      const assets = [...new Set(['index.html',...Object.keys(bundle).sort(), ...publicFiles])];
      const hash = createHash('sha256');
      for (const asset of Object.values(bundle)) hash.update(asset.type === 'chunk' ? asset.code : asset.source);
      for (const path of publicFiles) hash.update(await readFile('public/' + path));
      const worker = await readFile('src/sw.js', 'utf8');
      hash.update(worker);
      this.emitFile({
        type: 'asset', fileName: 'sw.js', source: worker
          .replace('__CACHE_VERSION__', hash.digest('hex').slice(0, 16))
          .replace('__FILES__', JSON.stringify(assets))
      });
    }
  }]
});
