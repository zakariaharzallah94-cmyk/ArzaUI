// node cliche.mjs <seconde> <sortie.png> [échelle] : une image du film
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
const [t, o, z] = process.argv.slice(2), serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') }), b = '/opt/pw-browsers/chromium_headless_shell';
const composition = await selectComposition({ serveUrl, id: 'Vertical', browserExecutable: b, logLevel: 'error' });
await renderStill({ serveUrl, composition, frame: Math.round(+t * 60), output: o, scale: +(z || 1), browserExecutable: b, logLevel: 'error' });
(await import('node:fs')).rmSync(serveUrl, { recursive: true });
