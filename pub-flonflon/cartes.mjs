// node cartes.mjs : images de la première carte de la roue (accueil et fin de la version courte) -> public/sites/
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') }), b = await openBrowser('chrome', { browserExecutable: '/opt/pw-browsers/chromium_headless_shell' });
for (const [id, nom] of [['CarteAccueil', 'flonflon'], ['Carte', 'flonflon-fin']]) {
  const composition = await selectComposition({ serveUrl, id, puppeteerInstance: b, logLevel: 'error' });
  await renderStill({ serveUrl, composition, frame: 0, output: 'out/carte.png', puppeteerInstance: b, logLevel: 'error' });
  execFileSync('convert', ['out/carte.png', '-resize', '624x', '-quality', '90', `public/sites/${nom}.webp`]);
}
await b.close({ silent: true }); fs.rmSync(serveUrl, { recursive: true });
