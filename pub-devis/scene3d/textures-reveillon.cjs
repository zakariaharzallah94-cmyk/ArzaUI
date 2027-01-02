// Textures de la pub « La place vide » : messages de sa fille, devis raturé, carton « Papa », écran signé → /home/user/pub3d/texr/
const { chromium } = require('playwright');
const fs = require('fs');
const commun = fs.readFileSync(__dirname + '/textures.cjs', 'utf8').split('const pages')[0].replace(/^const \{ chromium.*$|^const fs = .*$/gm, '');
const { css, verrou, b64 } = new Function('require', 'fs', commun + '; return { css, verrou, b64 }')(require, fs);
const O = '/home/user/pub3d/texr/', P = __dirname + '/../public/menuisier/';
const img = (n) => `data:image/png;base64,${b64(P + n + '.png')}`;
const heure = (t) => `<div style="text-align:center;font-size:46px;font-weight:700;color:#4d5b54;margin:56px 0 30px">${t}</div>`;
const elle = (t) => `<div style="width:fit-content;max-width:900px;margin:0 0 22px 44px;background:#fff;border-radius:58px 58px 58px 14px;padding:34px 52px 40px;font-size:82px;line-height:1.15;font-weight:800;color:#12211c">${t}</div>`;
const moi = (t) => `<div style="width:fit-content;max-width:830px;margin:0 44px 22px auto;background:#0f4c3a;color:#fff;border-radius:58px 58px 14px 58px;padding:34px 52px 40px;font-size:78px;line-height:1.15;font-weight:700">${t}</div>`;
const fil = (n) => `<body style="width:1170px;height:2532px;background:#ccd8d1;font-family:Outfit;position:relative;overflow:hidden">
<div style="background:#fff;padding:120px 48px 40px;display:flex;align-items:center;gap:36px;border-bottom:3px solid #d5ddd8"><div style="width:150px;height:150px;border-radius:50%;background:#ffc53d;color:#12211c;font-size:78px;font-weight:900;line-height:146px;text-align:center">L</div><div><div style="font-size:80px;font-weight:900;color:#12211c;line-height:1.1">Léa</div><div style="font-size:46px;color:#7a8781;font-weight:700">ma fille</div></div></div>
${heure('19:12')}${elle('Papa, tu rentres quand ?')}${moi('J’arrive, je finis un devis.')}${n > 1 ? heure('19:58') + elle('On a mis ta place à table') : ''}${n > 2 ? heure('20:31') + elle('On commence sans toi ?') : ''}</body>`;
const X = (x, y, l) => `<path d="M${x} ${y}q${l * .3} -14 ${l * .55} -4t${l * .45} -10M${x + 6} ${y + 16}q${l * .4} 10 ${l * .6} -6t${l * .36} -4" stroke="#1b2350" stroke-width="7" fill="none" stroke-linecap="round"/>`;
const lig = [['Panneaux chêne', '640', 0], ['Portes x3', '480', '555'], ['Rails + quinc.', '95', '120'], ['Fabrication', '12 h', '14 h'], ['Pose', '?', 0], ['Déplacement', '35', 0]];
const devis = `<body style="width:1480px;height:2100px;background:#fbfaf4 linear-gradient(#c9d6ea 3px,transparent 3px) 0 0/100% 50px;font-family:Main;color:#1b2350;position:relative;overflow:hidden;-webkit-text-stroke:1.6px #1b2350">
<div style="position:absolute;inset:0;background:linear-gradient(90deg,#c9d6ea 3px,transparent 3px) 0 0/50px 100%"></div><div style="position:absolute;left:170px;top:0;bottom:0;width:4px;background:#e08a8a"></div>
<div style="position:absolute;left:215px;top:70px;font-size:138px">Devis Mme Garnier</div><div style="position:absolute;left:215px;top:232px;font-size:92px">placard chêne sur mesure</div>
${lig.map(([a, b, c], i) => `<div style="position:absolute;left:215px;top:${430 + i * 190}px;font-size:112px">${a}</div><div style="position:absolute;left:890px;top:${430 + i * 190}px;font-size:118px">${b}</div>${c ? `<div style="position:absolute;left:1160px;top:${422 + i * 190}px;font-size:126px">${c}</div>` : ''}`).join('')}
<div style="position:absolute;left:215px;top:1640px;font-size:140px">Total</div><div style="position:absolute;left:700px;top:1640px;font-size:140px">1 850</div><div style="position:absolute;left:1120px;top:1640px;font-size:140px">2 090</div><div style="position:absolute;left:1130px;top:1830px;font-size:170px">???</div>
<svg width="1480" height="2100" style="position:absolute;inset:0">${X(880, 700, 230)}${X(880, 890, 170)}${X(880, 1080, 220)}${X(690, 1740, 330)}${X(1110, 1735, 330)}<path d="M1100 1840q180-90 320 20t-30 190t-320-20t40-200" stroke="#c22318" stroke-width="10" fill="none"/></svg></body>`;
const papa = `<body style="width:1100px;height:620px;background:#f7f1e4;font-family:Main;color:#7a1f22;position:relative;overflow:hidden;-webkit-text-stroke:4px #7a1f22"><div style="position:absolute;inset:34px;border:5px solid #b98a3c;border-radius:16px"></div><div style="position:absolute;left:0;right:0;top:70px;text-align:center;font-size:370px;line-height:1.1">Papa</div><svg width="1100" height="620" style="position:absolute;inset:0"><path d="M905 150c-34-46-98 6 0 82c98-76 34-128 0-82z" fill="#b3262b"/></svg></body>`;
const fini = `<body style="width:1170px;height:2532px;background:#eef4f0;position:relative;font-family:Outfit;overflow:hidden"><img src="${img('ecoute5')}" style="position:absolute;top:0;left:0;width:1170px;clip-path:inset(0 0 2337px 0)"><div style="position:absolute;top:560px;left:60px;right:60px;text-align:center"><div style="width:420px;height:420px;border-radius:50%;background:#178a50;margin:0 auto 70px;position:relative"><svg width="420" height="420"><path d="M118 218l66 68l124-140" stroke="#fff" stroke-width="44" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div style="font-size:150px;font-weight:900;color:#12211c;line-height:1.05">Devis signé</div><div style="font-size:78px;font-weight:700;color:#4d5b54;margin-top:34px">Mme Garnier</div><div style="font-size:150px;font-weight:900;color:#0f4c3a;margin-top:60px">2 332 €</div></div></body>`;
const nuit = 'radial-gradient(120% 60% at 30% 10%,#1d6b52 0,#0f4c3a 50%,#06231a 100%)';
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const rendre = async (n, w, h, html, o = O) => { await p.setViewportSize({ width: w, height: h }); await p.setContent('<!doctype html><meta charset=utf-8>' + css + html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(80); await p.screenshot({ path: o + n + '.png' }); };
  for (const n of [1, 2, 3]) await rendre('fil' + n, 1170, 2532, fil(n));
  await rendre('devis', 1480, 2100, devis); await rendre('papa', 1100, 620, papa); await rendre('fini', 1170, 2532, fini);
  await rendre('verrou', 1170, 2532, verrou(false).replace('17 décembre', '24 décembre').replace('22:47', '20:47').replace(/background:radial[^;]*;/, `background:${nuit};`), P);
  await b.close(); console.log('ok');
})();
