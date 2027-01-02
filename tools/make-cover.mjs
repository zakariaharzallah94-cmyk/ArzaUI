// Couverture TikTok (1080×1920) : une image forte de la vidéo + un titre court (Outfit 900, mot-clé sur pastille).
// Usage : node tools/make-cover.mjs <image.png> <sortie.jpg> "LIGNE 1" "*MOT-CLÉ*" "LIGNE 3" [couleurAccent]
// Les mots entre *astérisques* vont sur la pastille. Le titre reste dans la zone 22–55 % (au-dessus des boutons TikTok).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

// Playwright est installé globalement (require fonctionne partout, pas l'import ESM).
const { chromium } = createRequire(import.meta.url)('playwright');

const [img, out, ...rest] = process.argv.slice(2);
const accent = rest.length && rest[rest.length - 1].startsWith('#') ? rest.pop() : '#ffd84d';
const lines = rest;
const b64 = readFileSync(img).toString('base64');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const html = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@800;900&display=swap" rel="stylesheet">
<style>
 html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#111}
 .bg{position:absolute;inset:0;background:url(data:image/png;base64,${b64}) center/cover}
 .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,6,40,.55) 0%,rgba(10,6,40,.15) 38%,rgba(10,6,40,0) 60%,rgba(10,6,40,.35) 100%)}
 .t{position:absolute;left:60px;right:60px;top:300px;text-align:center;font-family:Outfit;font-weight:900;font-size:112px;line-height:1.02;letter-spacing:-2px;color:#fff;
    -webkit-text-stroke:10px rgba(26,16,80,.6);paint-order:stroke fill;text-shadow:0 12px 34px rgba(20,10,70,.55);text-transform:uppercase}
 .pill{display:inline-block;position:relative;isolation:isolate;color:#1e1650;-webkit-text-stroke:0;padding:0 .14em;margin:.06em 0;text-shadow:none}
 .pill:before{content:"";position:absolute;inset:.04em -.06em .02em;border-radius:.24em;background:linear-gradient(180deg,#ffe37a,${accent});transform:rotate(-2deg);z-index:-1;box-shadow:0 12px 28px rgba(20,10,70,.4)}
</style></head><body><div class="bg"></div><div class="shade"></div><div class="t">${lines
  .map((l) => esc(l).replace(/\*([^*]+)\*/g, '<span class="pill">$1</span>'))
  .join('<br>')}</div></body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out, type: 'jpeg', quality: 92 });
await browser.close();
console.log('couverture :', out);
