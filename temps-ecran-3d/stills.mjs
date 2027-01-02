// Images fixes de contrôle. Usage : node stills.mjs <dossier> <frame> [frame…]
// SCALE (0.5 par défaut), FMT=png (fond transparent avec LAYER=overlay), LAYER=3d|overlay, FX=full|dof|min.
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';

const [outDir, ...frames] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const chromiumOptions = { gl: process.env.GL ?? 'swangle' };
const browser = await openBrowser('chrome', { browserExecutable: process.env.CHROME ?? '/opt/pw-browsers/chromium_headless_shell', chromiumOptions });
const envVariables = { ...(process.env.LAYER ? { REMOTION_LAYER: process.env.LAYER } : {}), ...(process.env.FX ? { REMOTION_FX: process.env.FX } : {}) };
const composition = await selectComposition({ serveUrl, id: 'TempsEcran', puppeteerInstance: browser, envVariables });
const png = process.env.FMT === 'png';
for (const frame of frames.map(Number)) {
  const t0 = Date.now();
  await renderStill({ serveUrl, composition, frame, output: `${outDir}/f${String(frame).padStart(4, '0')}.${png ? 'png' : 'jpg'}`, imageFormat: png ? 'png' : 'jpeg', ...(png ? {} : { jpegQuality: 88 }), scale: Number(process.env.SCALE ?? 0.5), envVariables, puppeteerInstance: browser, timeoutInMilliseconds: 240000, chromiumOptions, onBrowserLog: (l) => l.type === 'error' && console.log('ERREUR', l.text.slice(0, 300)) });
  console.log('frame', frame, ((Date.now() - t0) / 1000).toFixed(1) + ' s');
}
await browser.close({ silent: true });
