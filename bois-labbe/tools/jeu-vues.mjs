// Planches de l'interface : node tools/jeu-vues.mjs <dist-xxx> <dossier> [ecrans=charge,titre,jeu,parler,dialogue,pause,credits] [tailles=960x540,844x390,390x844] [q=bas]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { lancer, PNJ_TEST } from './jeu-commun.mjs';
const [, , dist, out, ...r] = process.argv, o = Object.fromEntries(r.map((x) => x.split('='))), ecrans = (o.ecrans || 'titre,jeu,parler,dialogue,pause,credits').split(',');
mkdirSync(out, { recursive: true }); const { nav, ouvrir } = await lancer(dist);
for (const t of (o.tailles || '960x540,844x390,390x844').split(',')) {
  const mobile = t !== '960x540' && !/^1[2-9]/.test(t), S = await ouvrir({ taille: t, mobile, q: o.q || 'bas', dpr: +(o.dpr || 1) }), { page } = S, t0 = Date.now(), photo = async (n) => { await page.evaluate(() => { __bl.avancer(1, .016); __bl.image(); }); await page.screenshot({ path: join(out, `${t}-${n}.png`), timeout: 120000 }); console.log(t, n, ((Date.now() - t0) / 1000).toFixed(1), 's'); };
  if (ecrans.includes('charge')) { await page.waitForTimeout(600); await page.screenshot({ path: join(out, `${t}-charge.png`) }).catch(() => {}); }
  await S.attendre(); await page.addStyleTag({ content: '*,*::before,*::after{transition-duration:.01s!important;transition-delay:0s!important;animation-duration:.01s!important;animation-iteration-count:1!important}' }); await page.evaluate(PNJ_TEST); await page.waitForTimeout(1300);
  if (ecrans.includes('titre')) { await page.evaluate((n) => __bl.avancer(n, .1), +(o.avance || 4)); await photo('titre'); }
  await page.evaluate(() => __bl.mods.interface.entrer()); await page.waitForTimeout(200); await page.evaluate(() => __bl.avancer(40, .05)); await page.waitForTimeout(200);
  if (ecrans.includes('jeu')) await photo('jeu');
  if (ecrans.includes('parler') || ecrans.includes('dialogue')) {
    await page.evaluate(() => { const B = __bl, p = B.mods.pnj.position, J = B.mods.joueur, d = B.depart, l = Math.hypot(d.x - p.x, d.z - p.z), x = p.x + (d.x - p.x) / l * 2.1, z = p.z + (d.z - p.z) / l * 2.1; J.placer(x, z, Math.atan2(-(p.x - x), -(p.z - z)) * 180 / Math.PI, 0); B.avancer(30, .05); }); await page.waitForTimeout(150);
    if (ecrans.includes('parler')) await photo('parler');
    if (ecrans.includes('dialogue')) { await page.evaluate(() => { __bl.mods.interface.parler(); __bl.avancer(66, .04); }); await page.waitForTimeout(150); await photo('dialogue'); await page.evaluate(() => { __bl.mods.interface.finDialogue(); __bl.avancer(20, .05); }); await page.waitForTimeout(400); }
  }
  if (ecrans.includes('pause')) { await page.evaluate(() => __bl.mods.interface.mettrePause()); await page.waitForTimeout(150); await photo('pause'); }
  if (ecrans.includes('credits')) { await page.evaluate(() => __bl.mods.interface.credits(true)); await page.waitForTimeout(150); await photo('credits'); }
  console.log([...new Set(S.logs)].filter((l) => /error|warn|pageerror/i.test(l)).slice(0, 12).join('\n')); await S.cx.close();
}
await nav.close(); process.exit(0);
