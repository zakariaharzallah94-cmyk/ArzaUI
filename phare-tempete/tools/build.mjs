// Construit dist/ : game.js (tout le code en un seul fichier), index.html, et les ressources 3D.
import { build } from 'esbuild';
import { readdirSync, statSync, mkdirSync, copyFileSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const pub = join(root, 'public');
const dist = join(root, 'dist');
if (existsSync(dist)) rmSync(dist, { recursive: true });
mkdirSync(join(dist, 'assets', 'models'), { recursive: true });
mkdirSync(join(dist, 'assets', 'tex'), { recursive: true });

const manifest = [];
for (const sub of ['models', 'tex']) {
  for (const f of readdirSync(join(pub, 'assets', sub)).sort()) {
    const src = join(pub, 'assets', sub, f);
    if (f.endsWith('.glb')) {
      // l'hébergeur ne sert pas le type .glb : le modèle voyage en base64 dans un fichier JSON
      const out = f.replace(/\.glb$/, '.json');
      writeFileSync(join(dist, 'assets', sub, out), JSON.stringify({ glb: readFileSync(src).toString('base64') }));
      manifest.push({ path: `assets/${sub}/${out}`, size: statSync(join(dist, 'assets', sub, out)).size });
      continue;
    }
    copyFileSync(src, join(dist, 'assets', sub, f));
    manifest.push({ path: `assets/${sub}/${f}`, size: statSync(src).size });
  }
}
copyFileSync(join(pub, 'index.html'), join(dist, 'index.html'));

await build({
  entryPoints: [join(root, 'src', 'main.js')],
  bundle: true,
  format: 'iife',
  minify: !process.env.DEV,
  sourcemap: false,
  target: ['es2020'],
  outfile: join(dist, 'game.js'),
  define: { __MANIFEST__: JSON.stringify(manifest) },
  legalComments: 'none',
  logLevel: 'info',
});
const total = manifest.reduce((s, f) => s + f.size, 0);
console.log(`ressources : ${manifest.length} fichiers, ${(total / 1048576).toFixed(2)} Mo ; game.js : ${(statSync(join(dist, 'game.js')).size / 1024).toFixed(0)} Ko`);
