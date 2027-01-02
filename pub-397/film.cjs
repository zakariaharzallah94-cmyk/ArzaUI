/* node film.cjs essai <dossier> <t1,t2…> [ech] | node film.cjs <sortie.mp4> <de:à> : 60 i/s, 1080×1920 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const R = path.join(__dirname, '..'), T = { html: 'text/html', js: 'text/javascript', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2' };
(async () => {
  const s = http.createServer((q, r) => { const u = q.url.split('?')[0], f = u.startsWith('/pub3d/') ? '/home/user' + u : u.startsWith('/portfolio-sites/') ? R + u : __dirname + u; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(d); }); }).listen(0);
  await new Promise(r => s.on('listening', r)); const essai = process.argv[2] === 'essai', b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] }), p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => { console.log('ERREUR', e.message, (e.stack || '').split('\n')[1]); process.exit(1); }); await p.goto(`http://127.0.0.1:${s.address().port}/film.html?ech=${essai ? process.argv[5] || 1 : 1}`); await p.waitForFunction("document.title==='pret'", null, { timeout: 60000 });
  const prend = (t, q, n) => p.evaluate(async ([t, q, n]) => { await image(t, n); return document.getElementById('v').toDataURL('image/jpeg', q).slice(23); }, [t, q, n]);
  if (essai) { fs.mkdirSync(process.argv[3], { recursive: true }); for (const t of process.argv[4].split(',')) { const d = Date.now(); fs.writeFileSync(`${process.argv[3]}/${t}.jpg`, Buffer.from(await prend(+t, .9), 'base64')); console.log(t, Date.now() - d, 'ms'); } }
  else { const [a, z] = process.argv[3].split(':').map(Number), ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '60', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', process.argv[2]], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = a; i < z; i++) { const d = Buffer.from(await prend(i / 60, .97), 'base64'); if (!ff.stdin.write(d)) await new Promise(r => ff.stdin.once('drain', r)); if ((i - a) % 20 === 0) console.log(new Date().toISOString().slice(11, 19), i); } ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
  await b.close(); s.close();
})();
