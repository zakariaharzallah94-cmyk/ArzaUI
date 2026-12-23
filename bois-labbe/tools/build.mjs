// node tools/build.mjs [dossier=dist]   (DEV=1 : non minifié ; dossier dist-app : version appli, installable et jouable sans réseau)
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

if (process.argv[2] === 'dist-app') {
  const { createHash } = await import('node:crypto'), ici = (f) => join(dist, f), app = join(pub, 'app'); mkdirSync(ici('app'));
  for (const f of readdirSync(app)) if (f !== 'sw.js') copyFileSync(join(app, f), f === 'manifest.webmanifest' ? ici(f) : ici('app/' + f));
  const tete = `<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" type="image/png" href="/app/icone-192.png"><link rel="apple-touch-icon" href="/app/icone-180.png"><meta name="theme-color" content="#06070f"><meta name="robots" content="noindex">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Bois-l'Abbé"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="stylesheet" href="/app/app.css">
</head>`;
  let h = readFileSync(ici('index.html'), 'utf8').replace(/<meta name="claude:[^>]*>\n?/g, ''); if (!h.includes('</head>') || !h.includes('</body>')) throw new Error('index.html : balises attendues'); h = h.replace('</head>', () => tete).replace('</body>', '<script src="/app/app.js"></script>\n</body>'); writeFileSync(ici('index.html'), h);
  const L = {}, lire = (d) => { for (const e of readdirSync(join(dist, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) lire(p); else L[p] = createHash('sha256').update(readFileSync(join(dist, p))).digest('hex').slice(0, 10); } }; lire('');
  writeFileSync(ici('sw.js'), readFileSync(join(app, 'sw.js'), 'utf8').replace('/*FICHIERS*/{}', JSON.stringify(L))); console.log(`appli : ${Object.keys(L).length} fichiers gardés sur le téléphone`);
}
