// Rend quelques images clés pour vérifier la mise en scène.
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition, openBrowser } from '@remotion/renderer';
import path from 'node:path';

const frames = process.argv.slice(3).map(Number);
const outDir = process.argv[2];
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const browser = await openBrowser('chrome', { browserExecutable: '/opt/pw-browsers/chromium', chromiumOptions: { gl: 'swangle' } });
const composition = await selectComposition({ serveUrl, id: 'CoffreInterdit', puppeteerInstance: browser });
for (const frame of frames) {
  const t = Date.now();
  await renderStill({ serveUrl, composition, frame, output: `${outDir}/f${String(frame).padStart(4, '0')}.jpg`, imageFormat: 'jpeg', onBrowserLog: (l) => { if (String(l.text).includes('SYNCDBG') || l.type === 'error') console.log('LOG', l.text.slice(0, 200)); }, scale: 0.4, envVariables: { REMOTION_DPR: "0.55" }, puppeteerInstance: browser, timeoutInMilliseconds: 240000, chromiumOptions: { gl: 'swangle' } });
  console.log('frame', frame, Date.now() - t, 'ms');
}
await browser.close({ silent: true });
