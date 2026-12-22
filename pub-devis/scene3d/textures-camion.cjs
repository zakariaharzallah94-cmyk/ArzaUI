// Textures de la pub « Le tableau oublié » : devis au crayon signé, ticket de matériel, écran du camion → /home/user/pub3d/texc/
const { chromium } = require('playwright');
const fs = require('fs');
const commun = fs.readFileSync(__dirname + '/textures.cjs', 'utf8').split('const pages')[0].replace(/^const \{ chromium.*$|^const fs = .*$/gm, '');
const { css, devis, verrou } = new Function('require', 'fs', commun + '; return { css, devis, verrou }')(require, fs);
const O = '/home/user/pub3d/texc/'; fs.mkdirSync(O, { recursive: true });
const encre = 'stroke="#0d1a5c" fill="none" stroke-linecap="round" stroke-linejoin="round"';
const signe = `<text x="110" y="1480" font-family="Main" font-size="88" fill="#0d1a5c" stroke="#0d1a5c" stroke-width="2">Bon pour accord</text><path ${encre} stroke-width="7" d="M170 1620c40-120 90-110 70-20s-60 60-20 0 90-90 80-20 60-60 80-20 40 20 70-20 60-50 90-10 40 10 90-30M150 1650c150-40 330-50 470-60"/>`;
const page = devis('118', 'M. Petit', [['3 prises 16 A', '126'], ['main d’œuvre 2 j', '660'], ['déplacement', '35'], ['', ''], ['', '']], '821 €', signe).replaceAll('height:138px;', 'height:138px;overflow:hidden;').replace('MARC PLOMBERIE', 'NICO ÉLECTRICITÉ').replace('18 rue des Artisans, Lyon', '4 rue du Four, Lyon');
const L = (a, b) => `<div style="display:flex;justify-content:space-between"><span>${a}</span><span>${b}</span></div>`;
const ticket = `<body style="background:#f6f4ee;color:#222;font-family:'DejaVu Sans Mono',monospace;font-size:33px;padding:50px 40px;line-height:1.75"><div style="text-align:center;font-size:56px;font-weight:700">MATÉRIEL ÉLEC</div><div style="text-align:center;border-bottom:4px dashed #777;padding-bottom:26px;margin-bottom:26px">Ticket 22/12 · 08:12</div>${L('Tableau 2 rangées', '145,00')}${L('Inter diff. x2', '96,00')}${L('Disjoncteurs x8', '76,00')}<div style="border-top:4px dashed #777;margin-top:26px;padding-top:26px;font-weight:700;font-size:66px;line-height:1.2">${L('TOTAL', '317 €')}</div><div style="margin-top:40px">Payé par carte</div><div style="margin-top:50px;height:120px;background:repeating-linear-gradient(90deg,#222 0 6px,transparent 6px 11px,#222 11px 14px,transparent 14px 24px)"></div></body>`;
const ecran = `<body style="background:#0f1726;color:#fff;font-family:Outfit;width:1280px;height:720px;padding:60px"><div style="font-size:190px;font-weight:800;line-height:1">12:24</div><div style="font-size:50px;opacity:.75;margin-top:10px">Mardi 22 décembre</div><div style="position:absolute;left:60px;right:60px;bottom:56px;border-radius:40px;background:#2446c4;padding:38px 44px"><div style="font-size:40px;opacity:.8">Appel en cours</div><div style="font-size:74px;font-weight:800">Samir</div></div></body>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [n, w, h, html] of [['devis', 1240, 1754, page], ['ticket', 600, 1000, ticket], ['ecran', 1280, 720, ecran]]) { await p.setViewportSize({ width: w, height: h }); await p.setContent('<!doctype html><meta charset=utf-8>' + css + html); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: O + n + '.png' }); }
  await p.setViewportSize({ width: 1170, height: 2532 }); await p.setContent('<!doctype html><meta charset=utf-8>' + css + verrou(false).replace('jeudi 17 décembre', 'mardi 22 décembre').replace('22:47', '12:24')); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: __dirname + '/../public/camion/verrou.png' });
  await b.close(); console.log('ok');
})();
