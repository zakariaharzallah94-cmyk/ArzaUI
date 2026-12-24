// Planche de contrôle : node planche.mjs <Vertical|Paysage> <sortie.jpg> <secondes…>
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [id, sortie, ...ts] = process.argv.slice(2), dir = fs.mkdtempSync('out/p-');
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts'), symlinkPublicDir: true });
const nav = () => openBrowser('chrome', { browserExecutable: '/opt/pw-browsers/chromium_headless_shell' });
const files = ts.map((_, i) => `${dir}/${String(i).padStart(3, '0')}.jpg`);
process.on('exit', () => fs.rmSync(serveUrl, { recursive: true, force: true }));
await Promise.all([0, 1, 2].map(async (n) => {
  const b = await nav(), composition = await selectComposition({ serveUrl, id, puppeteerInstance: b, logLevel: 'error' });
  for (let i = n; i < ts.length; i += 3) await renderStill({ serveUrl, composition, frame: Math.round(ts[i] * 60), output: files[i], imageFormat: 'jpeg', scale: id === 'Vertical' ? 0.25 : 0.22, puppeteerInstance: b, logLevel: 'error', onBrowserLog: (l) => l.type === 'error' && console.log(l.text.slice(0, 300)) });
  await b.close({ silent: true });
}));
execFileSync('montage', [...ts.flatMap((t, i) => ['-label', t, files[i]]), '-tile', id === 'Vertical' ? '9x' : '5x', '-geometry', '+4+4', sortie]);
fs.rmSync(dir, { recursive: true });
