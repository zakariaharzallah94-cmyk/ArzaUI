// node tools/build.mjs [dossier=dist]   (DEV=1 : non minifié)
import { build } from 'esbuild';
import { readdirSync, statSync, mkdirSync, copyFileSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname, pub = join(root, 'public'), dist = join(root, process.argv[2] || 'dist');
if (!/^dist[-\w]*$/.test(process.argv[2] || 'dist')) throw new Error('dossier de sortie : dist ou dist-xxx');
if (existsSync(dist)) rmSync(dist, { recursive: true });
let total = 0, n = 0;
for (const sub of readdirSync(join(pub, 'assets'))) {
  mkdirSync(join(dist, 'assets', sub), { recursive: true });
  for (const f of readdirSync(join(pub, 'assets', sub)).sort()) {
    const src = join(pub, 'assets', sub, f), b64 = /\.(glb|bin)$/.exec(f), out = join(dist, 'assets', sub, b64 ? f + '.json' : f);
    if (b64) writeFileSync(out, JSON.stringify({ b64: readFileSync(src).toString('base64') })); else copyFileSync(src, out);
    total += statSync(out).size; n++;
  }
}
copyFileSync(join(pub, 'index.html'), join(dist, 'index.html'));
// MODS=sol,arbres : seuls ces modules sont pris dans src/, les autres viennent de src/stubs/ (versions simples qui marchent toujours)
const mods = (process.env.MODS || 'tout').split(','), stubs = { name: 'stubs', setup(b) { b.onResolve({ filter: /^\.\/\w+\.js$/ }, (a) => { const n = a.path.slice(2, -3), s = join(root, 'src', 'stubs', n + '.js'); if (a.importer.endsWith('/src/main.js') && mods[0] !== 'tout' && !mods.includes(n) && existsSync(s)) return { path: s }; }); } };
await build({ plugins: [stubs], entryPoints: [join(root, 'src', 'main.js')], bundle: true, format: 'iife', minify: !process.env.DEV, target: ['es2021'], outfile: join(dist, 'game.js'), legalComments: 'none', logLevel: 'warning' });
console.log(`ressources : ${n} fichiers, ${(total / 1048576).toFixed(2)} Mo ; game.js : ${(statSync(join(dist, 'game.js')).size / 1024).toFixed(0)} Ko`);
