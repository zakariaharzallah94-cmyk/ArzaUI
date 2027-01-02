// node filme.cjs <mode> <dossier> <ids séparés par des virgules>
//   ouv    : premier écran (1080×1920)          page : page entière en hauteur          film : vidéo mp4
//   t=1,2.5,... : images de la vidéo à ces secondes, côte à côte
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const R = '/home/user/ArzaUI', [mode, dos, ids] = process.argv.slice(2), TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(R, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise(k => srv.listen(0, '127.0.0.1', k)); const base = `http://127.0.0.1:${srv.address().port}/portfolio-sites/maquettes/index.html`; fs.mkdirSync(dos, { recursive: true });
  const nav = await chromium.launch(), film = mode === 'film' || mode.startsWith('t=');
  for (const id of ids.split(',')) {
    const c = await nav.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: mode === 'page' || mode.startsWith('t=') ? +(process.env.ECH || 1.5) : 3 }), p = await c.newPage(); p.on('pageerror', e => console.log(id, 'ERREUR', e.message)); p.on('console', m => m.type() === 'error' && console.log(id, m.text()));
    await p.goto(`${base}?f=${id}${film ? '&film=1' : ''}${process.env.BROUILLON ? '&brouillon=1' : ''}`); const ok = await p.evaluate(() => window.pret); if (ok !== true) { console.log(id, ok); await c.close(); continue; }
    if (mode === 'ouv') await p.screenshot({ path: `${dos}/${id}.png` });
    if (mode === 'page') {
      const d = await p.evaluate(() => { const x = []; document.querySelectorAll('h1,h2,h3,p,button,b,span').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.right > 361 || r.left < -1) && !e.closest('.chant')) x.push(e.textContent.slice(0, 40) + ' ' + Math.round(r.right)); }); return { x, l: document.documentElement.scrollWidth }; }); if (d.x.length || d.l > 360) console.log(id, 'déborde', JSON.stringify(d));
      const h = await p.evaluate(() => document.body.scrollHeight), n = Math.ceil((h - 640) / 530) + 1; for (let i = 0; i < n; i++) { await p.evaluate(y => scrollTo(0, y), i * 530); await p.waitForTimeout(60); await p.screenshot({ path: `${dos}/${id}-${String(i).padStart(2, '0')}.png` }); }
    }
    if (mode.startsWith('t=')) { let i = 0; const T = mode.slice(2).split(',').map(Number); let t = 0; for (const but of T) { while (t < but - 1e-6) { t = Math.min(but, t + 1 / 30); await p.evaluate(t => avance(t), t); } await p.screenshot({ path: `${dos}/${id}-t${String(i++).padStart(2, '0')}.png` }); } }
    if (mode === 'film') {
      const N = Math.round(await p.evaluate(() => DUREE) * 30), f = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=1080:1920:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-maxrate', '8M', '-bufsize', '12M', '-movflags', '+faststart', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', `${dos}/${id}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
      const t0 = Date.now(), cdp = await c.newCDPSession(p);
      for (let i = 0; i < N; i++) { await p.evaluate(t => new Promise(k => { avance(t); requestAnimationFrame(() => k()); }), i / 30); const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true }); if (!f.stdin.write(Buffer.from(data, 'base64'))) await new Promise(k => f.stdin.once('drain', k)); }
      f.stdin.end(); await new Promise(k => f.on('close', k)); console.log(id, N, 'images', Math.round((Date.now() - t0) / 1000), 's', (fs.statSync(`${dos}/${id}.mp4`).size / 1e6).toFixed(1), 'Mo');
    }
    await c.close();
  }
  await nav.close(); srv.close();
})();
