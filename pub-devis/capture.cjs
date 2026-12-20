const { chromium } = require('playwright');
const D = '/home/user/ArzaUI/devis-express-apercu/devis-express-apercu.html', O = '/home/user/ArzaUI/pub-devis/public/shots/';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 })).newPage();
  await p.goto('file://' + D); await p.addStyleTag({ content: '.apercu{display:none!important}' }); await p.waitForTimeout(1500);
  const s = (n, o = {}) => p.screenshot({ path: O + n + '.png', ...o });
  const zone = async (n, sel) => { const e = p.locator(sel).first(); await e.scrollIntoViewIfNeeded(); await e.screenshot({ path: O + n + '.png' }); };
  await s('accueil'); await s('accueil-long', { fullPage: true });
  await p.locator('a:visible', { hasText: 'Essayer gratuitement' }).first().click(); await p.waitForTimeout(800);
  await p.locator('textarea#desc').fill('Remplacement du rétroviseur gauche et peinture de la portière');
  await p.locator('input[placeholder="M. et Mme Dupont"]').fill('M. et Mme Martin');
  await p.locator('textarea[placeholder^="5 avenue Foch"]').fill('12 rue des Lilas\n69003 Lyon');
  await p.locator('input[placeholder="AB-123-CD"]').fill('GH-482-KT');
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300); await s('form');
  await p.locator('button:visible', { hasText: 'Chiffrer mon devis' }).click();
  await p.locator('text=Total TTC').first().waitFor({ timeout: 20000 }); await p.waitForTimeout(800);
  await s('devis-long', { fullPage: true });
  const boites = await p.evaluate(() => {
    const r = (el) => { const b = el.getBoundingClientRect(); return { x: b.x + scrollX, y: b.y + scrollY, w: b.width, h: b.height }; };
    const trouve = (t) => [...document.querySelectorAll('body *')].find((e) => e.children.length === 0 && e.textContent.trim().startsWith(t));
    let doc = trouve('Carrosserie du Parc'); while (doc && doc.getBoundingClientRect().width < 330) doc = doc.parentElement;
    const lignes = trouve('Ajuster le devis'), total = trouve('Total TTC');
    return { doc: doc && r(doc), lignes: lignes && r(lignes), total: total && r(total) };
  });
  require('fs').writeFileSync(O + 'boites.json', JSON.stringify(boites));
  await p.locator('button:visible', { hasText: 'Faire signer' }).first().click(); await p.waitForTimeout(800);
  const c = p.locator('canvas:visible').first(), bb = await c.boundingBox();
  await p.mouse.move(bb.x + bb.width * 0.15, bb.y + bb.height * 0.6); await p.mouse.down();
  for (let i = 0; i <= 50; i++) { const t = i / 50; await p.mouse.move(bb.x + bb.width * (0.15 + 0.7 * t), bb.y + bb.height * (0.55 - 0.28 * Math.sin(t * 10) * (1 - t * 0.7))); }
  await p.mouse.up(); await p.waitForTimeout(300); await s('signature');
  await p.locator('button:visible', { hasText: 'Valider la signature' }).click(); await p.waitForTimeout(1200);
  await s('signe'); await s('signe-long', { fullPage: true });
  await p.locator('button:visible', { hasText: /^Mes devis$/ }).first().click({ force: true }); await p.waitForTimeout(1000);
  await p.evaluate(() => window.scrollTo(0, 0)); await s('mes-devis');
  await b.close(); console.log('ok', JSON.stringify(boites));
})();
