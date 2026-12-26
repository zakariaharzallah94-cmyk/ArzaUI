// Textures dessinées de la pub : plaques émaillées, vieille planche, nouveau site, pochoirs, mètre, étiquettes. Usage : node faire.cjs <dossier de sortie>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const S = process.argv[2], P = '/home/user/pub3d/marteau/npm/fontsource-', b64 = f => fs.readFileSync(f).toString('base64');
const pol = (n, fam, w, l = 'latin') => `@font-face{font-family:${fam};font-weight:${w};src:url(data:font/woff2;base64,${b64(`${P}${n}-6.0.0/package/files/${n}-${l}-${w}-normal.woff2`)})}`;
const POL = pol('big-shoulders-stencil-display', 'Po', 900) + pol('barlow-condensed', 'Ba', 600) + pol('barlow-condensed', 'Ba', 700) + pol('caveat-brush', 'Pi', 400) + pol('hanken-grotesk', 'Ha', 500) + pol('hanken-grotesk', 'Ha', 700) + pol('hanken-grotesk', 'Ha', 800);
const im = f => 'data:image/' + path.extname(f).slice(1).replace('jpg', 'jpeg') + ';base64,' + b64(f), IMG = '../portfolio-sites/lormeau/img/';
const pages = {
  pochoir1: [1400, 560, `<div style="font:900 250px/.98 Po;color:#fff;text-align:center;letter-spacing:.01em;padding-top:26px">TAPE LE NOM<br>DE TA BOÎTE</div>`, 1],
  pochoir2: [1400, 170, `<div style="font:900 128px/1 Po;color:#fff;text-align:center;letter-spacing:.02em;padding-top:20px">CE QUE TES CLIENTS VOIENT</div>`, 1],
  plaque1: [1360, 430, `<div class=em style="--c:#0d5a45"><b style="font-size:190px;line-height:.86">UN CONCURRENT</b><i style="font-size:104px;font-weight:700;margin-top:4px">site à jour, photos</i></div>`],
  plaque2: [1360, 430, `<div class=em style="--c:#123c78"><b style="font-size:190px;line-height:.86">UN AUTRE</b><i style="font-size:104px;font-weight:700;margin-top:4px">site neuf, avis clients</i></div>`],
  final: [1360, 500, `<div class=em style="--c:#c4571c"><b style="font-size:196px;line-height:.86">ÉCRIS-MOI<br>TON MÉTIER</b></div>`],
  vieux: [1120, 1520, `<div style="padding:62px 40px;color:#14225c;font:400 78px/1.02 Pi;text-align:center;-webkit-text-stroke:5px currentColor"><div style="font-size:256px;line-height:.86;color:#a5140b;-webkit-text-stroke:9px currentColor">Ta boîte</div>
    <div style="margin:26px auto 34px;height:12px;background:#1c2c6b;border-radius:6px"></div><div style="font-size:176px;line-height:.86">site en<br>construction</div>
    <svg width=400 height=362 viewBox="0 0 430 390" style="margin:26px auto 14px;display:block"><path d="M215 18 402 356H28Z" fill="none" stroke="#9c1f16" stroke-width="30" stroke-linejoin="round"/><path d="M205 140h22l-4 116h-14zM202 284h28v28h-28z" fill="#1c2c6b"/></svg>
    <div style="font-size:100px;margin-top:24px">dernière mise à jour : 2014</div></div>`, 1],
  neuf: [1120, 3040, `<div style="background:#f4f1ec;color:#14181d;font-family:Ha;height:3040px">
    <div style="position:relative;height:1520px;background:url(${im(IMG + 'tuile.webp')}) 50% 45%/cover;color:#fff"><div style="position:absolute;inset:0;background:linear-gradient(#0a1016b0,#0a101610 34%,#0a101622 52%,#0a1016e6)"></div>
      <div style="position:absolute;left:64px;right:64px;top:56px;display:flex;justify-content:space-between;align-items:center;font:800 54px Ha"><span>Ta boîte</span><span style="display:flex;flex-direction:column;gap:13px"><i class=l></i><i class=l></i><i class=l style="width:46px"></i></span></div>
      <div style="position:absolute;left:64px;right:40px;bottom:70px"><div style="font:800 196px/.9 Ha;letter-spacing:-.045em">Un toit<br>posé pour<br>longtemps.</div>
      <div style="display:flex;gap:26px;margin-top:52px;font:700 52px Ha"><span style="background:#f2662b;padding:34px 48px;border-radius:14px">Demander un devis</span><span style="border:4px solid #fff;padding:30px 44px;border-radius:14px">Appeler</span></div></div></div>
    <div style="padding:84px 64px"><div style="font:800 116px/.95 Ha;letter-spacing:-.04em">Nos chantiers</div><div style="display:grid;gap:30px;margin-top:50px"><img src="${im(IMG + 'ardoise.webp')}" style="height:560px"><img src="${im(IMG + 'zinc.webp')}" style="height:560px"></div></div></div>`],
  et5: [900, 420, `<div class=et style="gap:36px"><b style="font-size:440px">5</b><span style="font-size:250px">pages</span></div>`], et10: [900, 420, `<div class=et style="gap:34px"><b style="font-size:430px;letter-spacing:-.03em">10</b><span style="font-size:150px;line-height:.96">fiches<br>produits</span></div>`],
  etn: [900, 420, `<div class=et style="gap:30px"><b style="font-size:270px;letter-spacing:-.02em">.fr</b><span style="font-size:122px;line-height:.98">domaine et<br>hébergement<br>1 an</span></div>`],
  titre: [1360, 420, `<div class=em style="--c:#f1e9d6;color:#15181c"><b style="font-size:168px;line-height:.9">TON NOUVEAU SITE</b><i style="font-size:100px;font-weight:700;margin-top:2px">exemple : un couvreur</i></div><style>.em:before{border-color:#15181c!important}</style>`],
  offre: [1360, 400, `<div class=em style="--c:#123c78"><b style="font-size:178px;line-height:.9">SITE COMPLET</b><i style="font-size:104px;font-weight:700;margin-top:2px">1 000 € tout compris</i></div>`],
  compris: [1360, 330, `<div class=em style="--c:#15181c"><b style="font-size:210px">TOUT COMPRIS</b></div>`], arza: [1240, 280, `<div class=em style="--c:#f1e9d6;color:#15181c"><b style="font-size:158px;letter-spacing:.1em;margin-right:-.1em">ARZA STUDIO</b></div><style>.em:before{border-color:#15181c!important;inset:16px!important;border-width:7px!important;border-radius:22px!important}</style>`],
};
(async () => {
  const n = await chromium.launch(), p = await n.newPage();
  for (const [k, [w, h, html, transp]] of Object.entries(pages)) {
    if (process.argv[3] && !process.argv.slice(3).includes(k)) continue;
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<style>${POL}*{box-sizing:border-box;margin:0}body{width:${w}px;height:${h}px;overflow:hidden;-webkit-font-smoothing:antialiased}img{width:100%;object-fit:cover;border-radius:18px;display:block}.l{height:8px;width:72px;background:#fff;border-radius:4px;align-self:flex-end}
      .em{width:${w}px;height:${h}px;background:var(--c);color:#fbf6e9;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;text-align:center}.em:before{content:'';position:absolute;inset:26px;border:9px solid #fbf6e9;border-radius:34px}
      .em b{font:700 216px/.9 Ba;letter-spacing:.012em}.em i{font:600 74px/1 Ba;margin-top:14px;letter-spacing:.02em}
      .et{width:${w}px;height:${h}px;background:#efe6cf;color:#1b1712;display:flex;align-items:center;gap:44px;padding:0 60px}.et b{font:700 400px/.8 Ba;color:#b7401a;letter-spacing:-.03em}.et span{font:700 128px/.88 Ba}</style>${html}`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path: `${S}/${k}.png`, omitBackground: !!transp });
  }
  // le ruban : 4,6 cm sur 1,2 m, gradué au centimètre, chiffres couchés dans le sens du ruban
  { const H = 5200, L = 200, cm = H / 120; let g = ''; for (let i = 0; i <= 120; i++) { const y = H - i * cm, f = i % 10 === 0; g += `<div style="position:absolute;right:0;top:${y}px;height:${f ? 5 : 3}px;width:${f ? 96 : i % 5 ? 34 : 54}px;background:#17130c"></div>`; if (i && i % 5 === 0) g += `<div style="position:absolute;left:26px;top:${y - 40}px;height:80px;font:700 ${f ? 96 : 70}px/80px Ba;color:${f ? '#b3231a' : '#17130c'}">${i}</div>`; }
    if (!process.argv[3] || process.argv.slice(3).includes('ruban')) { await p.setViewportSize({ width: L, height: H }); await p.setContent(`<style>${POL}body{margin:0;background:#f2b90f}</style>${g}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path: `${S}/ruban.png` }); } }
  await n.close(); console.log('ok');
})();
