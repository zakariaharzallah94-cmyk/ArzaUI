// Textures de la voiture (écran central, téléphone, ticket) → /home/user/pub3d/texh/*.png
const { chromium } = require('playwright');
const fs = require('fs');
const O = '/home/user/pub3d/texh/'; fs.mkdirSync(O, { recursive: true });
const police = (n) => `@font-face{font-family:O${n};src:url(data:font/ttf;base64,${fs.readFileSync(`${__dirname}/../public/fonts/Outfit-${n}.ttf`).toString('base64')})}`;
const css = `<style>${[400, 700, 800].map(police).join('')}*{box-sizing:border-box;margin:0}body{overflow:hidden}</style>`;
const rues = Array.from({ length: 16 }, (_, i) => `<path d="M${-100 + i * 95} 760 L${120 + i * 78 + (i % 3) * 40} -20" stroke="#26334d" stroke-width="${i % 4 ? 7 : 18}"/><path d="M-20 ${40 + i * 62} L1300 ${-40 + i * 66 + (i % 2) * 50}" stroke="#26334d" stroke-width="${i % 3 ? 6 : 16}"/>`).join('');
const P = {
  ecran: [1280, 720, `<body style="background:#0b111e;color:#fff;font-family:O700"><svg width="1280" height="720" style="position:absolute" fill="none">${rues}<path d="M520 760 L560 470 L760 400 L800 180 L1010 -20" stroke="#3f8cff" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><circle cx="545" cy="575" r="30" fill="#fff"/><path d="M545 552 l17 40 l-17 -10 l-17 10z" fill="#2b6fe8"/></svg>
    <div style="position:absolute;left:36px;top:32px;width:420px;border-radius:34px;background:rgba(18,28,48,.94);padding:28px 32px"><div style="font:92px O800;line-height:1">18:52</div><div style="font:34px O400;opacity:.75;margin-top:8px">Vendredi 18 décembre</div></div>
    <div style="position:absolute;left:36px;bottom:32px;width:420px;border-radius:34px;background:#1a9b5b;padding:26px 32px"><div style="font:44px O800">↱ 300 m</div><div style="font:30px O400;opacity:.9">Maison · 12 min</div></div></body>`],
  tel: [1170, 2532, `<body style="height:2532px;background:radial-gradient(circle at 50% 22%,#ffb36b,#d6506a 38%,#4a2a7a 70%,#1c1440);color:#fff;text-align:center"><div style="font:64px O700;margin-top:330px">vendredi 18 décembre</div><div style="font:290px O800;line-height:1.05;letter-spacing:-8px">18:52</div>
    <div style="position:absolute;left:60px;right:60px;top:1080px;border-radius:70px;background:rgba(255,255,255,.93);color:#14141c;padding:56px 60px;text-align:left"><div style="font:66px O800">Maman</div><div style="font:62px O400;margin-top:12px">Appel manqué (3)</div></div></body>`],
  ticket: [600, 1100, `<body style="background:#f4f2ec;color:#333;font-family:monospace;font-size:34px;padding:50px 44px;line-height:1.7"><div style="text-align:center;font-size:52px;font-weight:700">STATION</div><div style="text-align:center">Ticket client</div><br>Café ........ 1<br>Sandwich .... 1<br>Frites ...... 1<br><br><div style="border-top:4px dashed #888;padding-top:20px;font-weight:700;font-size:44px">MERCI, BONNE ROUTE</div></body>`],
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [n, [w, h, html]] of Object.entries(P)) { await p.setViewportSize({ width: w, height: h }); await p.setContent('<!doctype html><meta charset=utf-8>' + css + html); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: O + n + '.png' }); }
  await b.close(); console.log('ok');
})();
