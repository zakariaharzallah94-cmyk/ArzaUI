// Vraies captures de l'app pour une pub (par défaut « 22 h 47 »). Usage : node capture-plombier.cjs [histoire.json] → public/<dossier>/
const { chromium } = require('playwright');
const fs = require('fs');
const D = '/home/user/ArzaUI/devis-express-apercu/devis-express-apercu.html', H = { dossier: 'plomb', nom: 'Marc Plomberie', metier: 'Plombier', client: 'Mme Lopez', quand: '2026-12-17T22:49:00', mots: ['Changer', 'un', 'chauffe-eau', '200', 'litres'], ...(process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2])) : {}) }, O = `${__dirname}/public/${H.dossier}/`;
fs.mkdirSync(O, { recursive: true });
const MOTS = H.mots;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await c.addInitScript((H) => {
    window.webkitSpeechRecognition = class { start() { window.__r = this; } stop() { this.onend && this.onend(); } };
    localStorage.setItem('devis-express:entreprise', JSON.stringify({ nom: H.nom, adresse: '18 rue des Artisans\n69003 Lyon', telephone: '06 00 00 00 00', email: 'contact@exemple.fr', siret: '12345678900012', tva_intra: H.franchise ? '' : 'FR00123456789', franchise_tva: !!H.franchise, mediateur: 'Médiateur', metier: H.metier, taux_horaire: 55, deplacement: 35, assureur: 'Assureur Pro', numero_police: 'DEC-000000', zone_couverture: 'France métropolitaine' }));
    localStorage.setItem('devis-express:devis', '[]');
  }, H);
  const p = await c.newPage(); p.setDefaultTimeout(6000); await p.clock.setFixedTime(new Date(H.quand));
  await p.goto('file://' + D); await p.addStyleTag({ content: '.apercu{display:none!important}*{caret-color:transparent!important}' }); await p.waitForTimeout(1200);
  const s = (n, o = {}) => p.screenshot({ path: O + n + '.png', ...o });
  await p.locator('a:visible', { hasText: 'Essayer gratuitement' }).first().click(); await p.waitForTimeout(700);
  await p.evaluate(() => {
    let e = [...document.querySelectorAll('body *')].find((x) => x.children.length === 0 && x.textContent.trim().startsWith('Essai gratuit')); // bandeau d'essai masqué
    while (e.parentElement && e.parentElement.getBoundingClientRect().height < 110) e = e.parentElement;
    e.style.display = 'none'; window.scrollTo(0, 0);
    const m = [...document.querySelectorAll('label')].find((x) => x.textContent.includes('relances automatiques')); // pas encore en production
    if (m) m.style.display = 'none';
  }); await s('vide');
  const dicter = p.locator('button:visible', { hasText: 'Dicter' }).first();
  const boites = { dicter: await dicter.boundingBox() };
  await dicter.click(); await p.waitForTimeout(250); await s('ecoute0');
  boites.desc = await p.locator('textarea#desc').boundingBox();
  for (let i = 1; i <= MOTS.length; i++) {
    await p.locator('textarea#desc').fill(MOTS.slice(0, i).join(' ') + (i === MOTS.length ? '' : ' ')); await p.waitForTimeout(80); await p.evaluate(() => window.scrollTo(0, 0)); await s('ecoute' + i);
  }
  await p.locator('button:visible', { hasText: 'écoute' }).first().click(); await p.waitForTimeout(200);
  await p.locator('input[placeholder="M. et Mme Dupont"]').fill(H.client);
  await p.locator('textarea[placeholder^="5 avenue Foch"]').fill('12 rue des Lilas\n69003 Lyon');
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200); await s('rempli');
  await s('rempli-long', { fullPage: true, style: 'nav{visibility:hidden!important}' });
  const bt = p.locator('button:visible', { hasText: 'Chiffrer mon devis' }); await bt.scrollIntoViewIfNeeded(); boites.chiffrer = await bt.boundingBox(); await s('bouton');
  await bt.click(); await p.waitForTimeout(700); await s('calcul');
  await p.locator('text=Total TTC').first().waitFor({ timeout: 20000 }); await p.waitForTimeout(700); await s('devis'); await s('devis-long', { fullPage: true });
  await p.locator('button:visible', { hasText: 'Faire signer' }).first().click(); await p.waitForTimeout(700); await s('sign0');
  const cv = p.locator('canvas:visible').first(), bb = await cv.boundingBox(); boites.canvas = bb;
  await p.mouse.move(bb.x + bb.width * 0.15, bb.y + bb.height * 0.6); await p.mouse.down();
  for (let i = 0; i <= 60; i++) { const t = i / 60; await p.mouse.move(bb.x + bb.width * (0.15 + 0.7 * t), bb.y + bb.height * (0.55 - 0.28 * Math.sin(t * 10) * (1 - t * 0.7))); if (i % 6 === 0 && i) await s('sign' + i / 6); }
  await p.mouse.up();
  const v = p.locator('button:visible', { hasText: 'Valider la signature' }); boites.valider = await v.boundingBox();
  await v.click(); await p.waitForTimeout(1200); await s('signe'); await s('signe-long', { fullPage: true });
  await p.setViewportSize({ width: 1280, height: 2200 }); await p.waitForTimeout(500);
  const doc = await p.evaluateHandle((nom) => {
    let e = [...document.querySelectorAll('body *')].find((x) => x.children.length === 0 && x.textContent.trim() === nom && x.getBoundingClientRect().width > 0);
    while (e.parentElement && e.getBoundingClientRect().height < 600) e = e.parentElement;
    return e;
  }, H.nom);
  await doc.asElement().screenshot({ path: O + 'document.png' }); boites.document = await doc.asElement().boundingBox();
  fs.writeFileSync(O + 'boites.json', JSON.stringify(boites, null, 1));
  await b.close(); console.log(JSON.stringify(boites));
})();
