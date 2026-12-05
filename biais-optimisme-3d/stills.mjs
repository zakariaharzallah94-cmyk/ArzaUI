// Rend des images fixes pour vérifier la composition avant le rendu complet.
// Usage : node stills.mjs <dossier> <frame> [frame…]
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';

const [outDir, ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const chromiumOptions = { gl: process.env.GL ?? 'swangle' };
const browser = await openBrowser('chrome', { browserExecutable: process.env.CHROME ?? '/opt/pw-browsers/chromium', chromiumOptions });
const composition = await selectComposition({ serveUrl, id: process.env.COMP ?? 'BiaisOptimisme', puppeteerInstance: browser });
for (const frame of frames.map(Number)) {
  await renderStill({ serveUrl, composition, frame, output: `${outDir}/f${String(frame).padStart(3, '0')}.${process.env.FMT === 'png' ? 'png' : 'jpg'}`, imageFormat: process.env.FMT === 'png' ? 'png' : 'jpeg', scale: 0.5, envVariables: { REMOTION_DPR: '1', ...(process.env.LAYER ? { REMOTION_LAYER: process.env.LAYER } : {}), ...(process.env.DBG ? { DBG: process.env.DBG } : {}) }, puppeteerInstance: browser, timeoutInMilliseconds: 240000, chromiumOptions, onBrowserLog: (l) => l.type === 'error' && console.log('ERREUR', l.text.slice(0, 300)) });
  console.log('frame', frame);
}
await browser.close({ silent: true });
