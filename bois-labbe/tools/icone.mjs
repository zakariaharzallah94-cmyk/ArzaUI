// Icône de l'appli : rendu Blender (tools/icone3d.py → raw/icone/plein.png et marge.png) + halo + « Bois-l'Abbé ». node tools/icone.mjs → public/app/*.png
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs'; import sharp from 'sharp';
const { chromium } = createRequire(import.meta.url)('playwright'), R = new URL('..', import.meta.url).pathname;
const police = /@font-face\{[^}]+\}/.exec(readFileSync(R + 'public/index.html', 'utf8'))[0];
const fond = async (f) => { const a = await sharp(R + 'raw/icone/' + f).resize(1024, 1024, { kernel: 'lanczos3' }).toColourspace('srgb').png().toBuffer(), halo = await sharp(a).linear(1.35, -112).blur(26).png().toBuffer();
  return sharp(await sharp(a).composite([{ input: halo, blend: 'screen' }]).png().toBuffer()).linear(1.10, -4).sharpen({ sigma: .8 }).png().toBuffer(); };
const page = (b, y, l, t) => `<!doctype html><style>${police}html,body{margin:0}</style><svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs>
<linearGradient id="o" x2="0" y2="1"><stop offset="0" stop-color="#07040c" stop-opacity="0"/><stop offset=".45" stop-color="#07040c" stop-opacity=".62"/><stop offset="1" stop-color="#07040c" stop-opacity=".9"/></linearGradient>
<linearGradient id="e" x2="0" y2="1"><stop offset="0" stop-color="#fff6e4"/><stop offset="1" stop-color="#e8c79c"/></linearGradient><filter id="h" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="15"/></filter></defs>
<image href="data:image/png;base64,${b.toString('base64')}" width="1024" height="1024"/><rect y="${y - t * 1.35}" width="1024" height="${1024 - y + t * 1.35}" fill="url(#o)"/>
${['fill="#ff3a20" opacity=".55" filter="url(#h)"', 'fill="url(#e)"'].map((s) => `<text x="512" y="${y}" text-anchor="middle" font-family="Zen Antique" font-size="${t}" textLength="${l}" lengthAdjust="spacingAndGlyphs" ${s}>Bois-l’Abbé</text>`).join('')}</svg>`;
const nav = await chromium.launch(), pg = await nav.newPage({ viewport: { width: 1024, height: 1024 } }), S = async (h) => { await pg.setContent(h); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(250); return pg.screenshot(); };
const plein = await S(page(await fond('plein.png'), 948, 764, 154)), marge = await S(page(await fond('marge.png'), 838, 548, 110)); await nav.close();
const sort = (b, n, f) => sharp(b).resize(n, n, { kernel: 'lanczos3' }).png({ compressionLevel: 9, palette: true, quality: 92, dither: .6 }).toFile(R + 'public/app/' + f);
for (const n of [512, 192, 180]) await sort(plein, n, `icone-${n}.png`); await sort(marge, 512, 'icone-masque-512.png'); await sharp(plein).toFile(R + 'vues/icone/1024.png');
