// meuble-build.mjs : menuisier/src/meuble.js + three -> menuisier/meuble.js (window.Meuble)
import { createRequire } from 'node:module';
const M = new URL('../../phare-tempete/node_modules/', import.meta.url).pathname, { build } = createRequire(M)('esbuild'), D = new URL('../menuisier/', import.meta.url).pathname;
await build({ entryPoints: [D + 'src/meuble.js'], outfile: D + 'meuble.js', bundle: true, minify: true, format: 'iife', globalName: 'Meuble', target: 'es2020', nodePaths: [M], legalComments: 'eof' });
