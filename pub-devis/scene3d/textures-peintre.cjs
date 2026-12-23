// Textures de la pub « Depuis lundi » : conversation avec la cliente, pense-bêtes, étiquettes de peinture → /home/user/pub3d/texp/
const { chromium } = require('playwright');
const fs = require('fs');
const commun = fs.readFileSync(__dirname + '/textures.cjs', 'utf8').split('const pages')[0].replace(/^const \{ chromium.*$|^const fs = .*$/gm, '');
const { css, verrou, b64 } = new Function('require', 'fs', commun + '; return { css, verrou, b64 }')(require, fs);
const O = '/home/user/pub3d/texp/', P = __dirname + '/../public/peintre/'; fs.mkdirSync(O, { recursive: true });
const img = (n) => `data:image/png;base64,${b64(P + n + '.png')}`;
const jour = (t) => `<div style="text-align:center;font-size:46px;font-weight:700;color:#4d5b54;margin:56px 0 30px">${t}</div>`;
const elle = (t, fort) => `<div style="max-width:900px;margin:0 0 22px 44px;background:${fort ? '#fff' : '#fff'};border-radius:58px 58px 58px 14px;padding:34px 48px 38px;font-size:73px;line-height:1.18;font-weight:${fort ? 800 : 700};color:#12211c;box-shadow:0 4px 0 rgba(0,0,0,.05)">${t}</div>`;
const moi = (t) => `<div style="max-width:830px;margin:0 44px 22px auto;background:#0f4c3a;color:#fff;border-radius:58px 58px 14px 58px;padding:34px 48px 38px;font-size:73px;line-height:1.18;font-weight:700">${t}</div>`;
const fil = (n) => `<body style="width:1170px;height:2532px;background:#ccd8d1;font-family:Outfit;position:relative;overflow:hidden">
<div style="background:#fff;padding:120px 48px 40px;display:flex;align-items:center;gap:36px;border-bottom:3px solid #d5ddd8"><div style="width:150px;height:150px;border-radius:50%;background:#ffc53d;color:#12211c;font-size:78px;font-weight:900;line-height:146px;text-align:center">P</div><div><div style="font-size:76px;font-weight:900;color:#12211c;line-height:1.1">Mme Perrin</div><div style="font-size:46px;color:#7a8580;font-weight:700">salon à repeindre</div></div></div>
${jour('Lundi 18:12')}${elle('Bonjour ! Vous pouvez me faire un devis pour le salon ?')}${moi('Oui bien sûr, je vous l’envoie ce soir.')}${n > 1 ? jour('Mardi 19:40') + elle('Bonsoir, vous avez pu faire le devis ?') : ''}${n > 2 ? jour('Aujourd’hui 12:31') + elle('Désolée, j’ai pris un autre peintre.', true) : ''}</body>`;
const post = (l, x = '') => `<body style="width:760px;height:760px;background:linear-gradient(#ffd863,#ffcb3f);font-family:Main;color:#1b1f3a;padding:56px 50px;-webkit-text-stroke:2.4px #1b1f3a"><div style="font-size:150px;line-height:1.02">${l}</div><svg width="760" height="760" style="position:absolute;inset:0">${x}</svg></body>`;
const barre = '<path d="M60 330q180-40 330-16t310-34M70 372q200 20 330-14t290-10" stroke="#c22318" stroke-width="13" fill="none" stroke-linecap="round"/>';
const etiq = (c, t, s) => `<body style="width:2400px;height:760px;background:#f4f4ef;font-family:Outfit;color:#12211c;position:relative;overflow:hidden">${[0, 1200].map((x) => `<div style="position:absolute;left:${x}px;top:0;width:1200px;height:760px"><div style="position:absolute;left:0;right:0;bottom:0;height:250px;background:${c}"></div><div style="position:absolute;left:90px;top:80px;font-size:150px;font-weight:900;letter-spacing:-4px">${t}</div><div style="position:absolute;left:94px;top:250px;font-size:62px;font-weight:700;color:#566">${s}</div><div style="position:absolute;left:94px;bottom:80px;font-size:80px;font-weight:900;color:#fff">10 L</div></div>`).join('')}</body>`;
const clavier = `<body style="width:1500px;height:1000px;background:#8d9095"></body>`;
const fini = `<body style="width:1170px;height:2532px;background:#eef4f0;position:relative;font-family:Outfit;overflow:hidden"><img src="${img('ecoute5')}" style="position:absolute;top:0;left:0;width:1170px;clip-path:inset(0 0 2337px 0)"><div style="position:absolute;top:236px;left:40px;right:40px;height:170px;border-radius:85px;background:#178a50;color:#fff;font-weight:900;font-size:80px;display:flex;align-items:center;justify-content:center">✓ Devis signé</div><img src="${img('document')}" style="position:absolute;top:460px;left:40px;width:1090px;border-radius:30px;box-shadow:0 20px 60px rgba(20,60,40,.2)"></body>`;
const fondvert = 'radial-gradient(120% 60% at 30% 10%,#1d6b52 0,#0f4c3a 50%,#06231a 100%)';
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const rendre = async (n, w, h, html, o = O) => { await p.setViewportSize({ width: w, height: h }); await p.setContent('<!doctype html><meta charset=utf-8>' + css + html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(80); await p.screenshot({ path: o + n + '.png' }); };
  for (const n of [1, 2, 3]) await rendre(n < 3 ? 'fil' + n : 'fil', 1170, 2532, fil(n));
  await rendre('post1', 760, 760, post('Devis<br>Mme Perrin<br>salon', barre)); await rendre('post2', 760, 760, post('Devis<br>M. Petit<br>2 chambres')); await rendre('post3', 760, 760, post('Devis<br>M. Diallo<br>garage'));
  await rendre('etiq1', 2400, 760, etiq('#2f6b52', 'MAT VELOURS', 'Murs et plafonds')); await rendre('etiq2', 2400, 760, etiq('#c9cdc8', 'SOUS-COUCHE', 'Blanc mat'));
  await rendre('fini', 1170, 2532, fini);
  await rendre('verrou', 1170, 2532, verrou(false).replace('jeudi 17 décembre', 'mercredi 23 décembre').replace('22:47', '12:36').replace(/background:radial[^;]*;/, `background:${fondvert};`), P);
  await b.close(); console.log('ok');
})();
