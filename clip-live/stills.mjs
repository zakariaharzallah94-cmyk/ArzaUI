import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
const [outDir, ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const composition = await selectComposition({ serveUrl, id: 'ClipLive', browserExecutable: '/opt/pw-browsers/chromium' });
for (const frame of frames.map(Number)) {
  await renderStill({ serveUrl, composition, frame, output: `${outDir}/c${String(frame).padStart(3, '0')}.jpg`, imageFormat: 'jpeg', scale: 0.4, browserExecutable: '/opt/pw-browsers/chromium' });
}
console.log('ok');
