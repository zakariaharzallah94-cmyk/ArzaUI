// Images fixes de contrôle. Usage : node stills.mjs <dossier> <frame> [frame…]  (SCALE 0.5 par défaut)
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';

const [outDir, ...frames] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts'), symlinkPublicDir: true });
const browser = await openBrowser('chrome', { browserExecutable: process.env.CHROME ?? '/opt/pw-browsers/chromium_headless_shell' });
const composition = await selectComposition({ serveUrl, id: process.env.COMPO ?? 'PubDevis', puppeteerInstance: browser });
for (const frame of frames.map(Number)) {
  await renderStill({ serveUrl, composition, frame, output: `${outDir}/f${String(frame).padStart(4, '0')}.jpg`, imageFormat: 'jpeg', jpegQuality: 88, scale: Number(process.env.SCALE ?? 0.5), puppeteerInstance: browser, timeoutInMilliseconds: 120000, onBrowserLog: (l) => l.type === 'error' && console.log('ERREUR', l.text.slice(0, 300)) });
}
console.log('ok', frames.length);
await browser.close({ silent: true });
