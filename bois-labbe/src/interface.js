// Titre, aide, carte, noms de rues, repère, dialogue de MUWWEIZ, pause, crédits.
import * as THREE from 'three';
import { ruesEtLieux, petiteCarte } from './interface-carte.js';

const P = new URLSearchParams(location.search), VUE = P.has('test') && !P.has('ecran'); // images de contrôle des autres modules : aucune interface
const $ = (s, r = document) => r.querySelector(s), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const garde = (k, v) => { try { localStorage.setItem(k, v); return localStorage.getItem(k) === String(v); } catch { return false; } }, efface = (k) => { try { localStorage.removeItem(k); } catch {} }, lit = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
let titre = null;

// dès le lancement : l'écran titre reprend le bloc de chargement de la page
if (!VUE) {
  const meta = $('meta[name=viewport]') || document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'viewport' }));
  meta.content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
  titre = el('<div id="titre"></div>'); document.body.append(el('<div id="voile"></div>'), titre); titre.append($('#chargement .bloc'), $('#chargeTxt'));
  const part = (p) => $('.t', titre).style.setProperty('--part', Math.max(.03, Math.min(1, p)).toFixed(3)); let vu = 0;
  queueMicrotask(() => window.__bl?.ecouter('progres', ({ part: p }) => { vu = Math.max(vu, p >= 1 ? 1 : .06 + p * .92 + .05); part(vu); }));
}

const QUAL = [['bas', 'Fluide'], ['moyen', 'Équilibré'], ['haut', 'Beau']];
const choixQualite = ({ mobile, auto, q }) => `<div class="choix" role="group" aria-label="Qualité de l'image">${(mobile ? [['auto', 'Auto'], ...QUAL] : QUAL).map(([k, n]) => `<button type="button" data-q="${k}" aria-pressed="${auto ? k === 'auto' : k === q.nom}">${n}</button>`).join('')}</div>`;

export async function creer(ctx) {
  if (VUE) return { maj() {} };
  const { monde, mods } = ctx, J = mods.joueur, E = J?.entrees, corps = document.body, V = new THREE.Vector3();
  const lieux = await ctx.charge.json('data/interface-lieux.json').catch(() => []), noms = ruesEtLieux(monde, lieux);

  titre.append(el(`<div class="actions"><button type="button" class="pinceau" id="entrer">Entrer</button>${choixQualite(ctx)}<button type="button" class="lien pousse" data-page="credits">Crédits</button></div>`));
  const hud = el(`<div id="hud"><div id="brume"></div><button type="button" id="carte" aria-label="Plier ou déplier la carte"><canvas></canvas></button><div id="rue"></div><div id="lieu" role="status"><b></b></div><div id="repere"><i></i><span></span></div>
    <button type="button" id="parler" class="pinceau"><span><kbd>E</kbd>Parler</span></button><div id="aide"><span class="pc">ZQSD pour marcher, la souris pour regarder, Maj pour courir</span><div class="doigt"><span>Marcher</span><span>Regarder</span></div></div>
    <button type="button" class="rond doigt" id="bCourir" aria-label="Courir" aria-pressed="false"><svg viewBox="0 0 24 24"><circle cx="15.5" cy="4" r="1.8"/><path d="M6 9.5l4-2.6 4 1.6-3 5 3.4 2.8L13 22M11 13.5L8.500 17.5H4M14 8.500l2 3h3.500"/></svg></button>
    <button type="button" class="rond doigt" id="bSaut" aria-label="Sauter"><svg viewBox="0 0 24 24"><path d="M5 13l7-7 7 7M5 20h14"/></svg></button>
    <button type="button" class="rond" id="bPause" aria-label="Pause"><svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg></button><div id="joy"><i></i></div></div>`);
  const dial = el('<div id="dialogue" role="dialog" aria-label="Dialogue"><div><strong></strong><p aria-live="polite"></p></div></div>');
  const pause = el(`<div id="pause" class="page defile" hidden><div><h2>Pause</h2>
    <div class="ligne"><span>Qualité</span>${choixQualite(ctx)}</div><div class="ligne"><span>Son</span><button type="button" class="lien" id="bSon"></button></div>
    <p id="mesure" class="petit"></p>
    <label class="ligne"><span>Sensibilité du regard</span><input type="range" min=".4" max="2.2" step=".1" id="sens"></label>
    <p id="touches" class="pc"><b>ZQSD</b> ou <b>flèches</b> marcher, <b>Maj</b> courir, <b>Espace</b> sauter, <b>E</b> parler, <b>C</b> carte, <b>Échap</b> pause</p>
    <div class="bas"><button type="button" class="pinceau" id="reprendre">Reprendre</button><button type="button" class="lien pousse" data-page="credits">Crédits</button></div></div></div>`);
  const cred = el(`<div id="credits" class="page defile" hidden><div><h2>Crédits</h2><p>Version fantastique non officielle du quartier du Bois-l’Abbé, à Champigny-sur-Marne et Chennevières-sur-Marne.</p>
    <p>Plan et relief : IGN<br>Carte : © les contributeurs OpenStreetMap (ODbL)<br>Photos de référence : Panoramax / Carto’Cité (CC-BY-SA 4.0)</p><div id="listeCredits"></div><div class="bas"><button type="button" class="pinceau" id="fermer">Retour</button></div></div></div>`);
  corps.append(hud, dial, pause, cred); corps.classList.toggle('tactile', E?.tactile ?? ctx.mobile); ctx.ecouter('tactile', (v) => corps.classList.toggle('tactile', v));

  const carte = petiteCarte($('#carte canvas', hud), monde), bCarte = $('#carte', hud), rue = $('#rue', hud), lieu = $('#lieu', hud), lieuTxt = $('b', lieu), rep = $('#repere', hud), repD = $('span', rep), bParler = $('#parler', hud), aide = $('#aide', hud), joy = $('#joy', hud), brume = $('#brume', hud), bCourir = $('#bCourir', hud), voile = $('#voile');
  const I = { parle: false, dialogue: null };
  if (lit('bl.carte') === '0') bCarte.classList.add('pliee');

  // --- boutons : un appui au doigt répond tout de suite, sans gêner les autres doigts
  const appui = (b, f) => { let t = 0; b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); t = performance.now(); f(); }, { passive: false }); b.addEventListener('click', () => { if (performance.now() - t > 700) f(); }); };
  const plier = () => { const p = bCarte.classList.toggle('pliee'); garde('bl.carte', p ? 0 : 1); setTimeout(() => { der = 0; }, 360); };
  appui(bCarte, plier); ctx.ecouter('toucheCarte', () => J.etat === 'jeu' && plier());
  appui(bCourir, () => { E.courir = !E.courir; }); appui($('#bSaut', hud), () => E.coup('saut')); appui(bParler, () => E.coup('action')); appui($('#bPause', hud), () => mettrePause());
  ctx.ecouter('joystick', (j) => { joy.classList.toggle('vu', j.actif); if (j.actif) { joy.style.transform = `translate(${j.x}px,${j.y}px)`; joy.firstChild.style.transform = `translate(${j.dx}px,${j.dy}px)`; } });

  ctx.ecouter('capture', ({ captive }) => { ctx.renderer.domElement.style.cursor = captive ? 'none' : 'grab'; });

  // --- titre
  const entrer = () => {
    if (J.etat !== 'titre') return; ctx.emettre('geste'); J.etat = 'entree'; E.capturer(); titre.style.opacity = 0; titre.style.pointerEvents = 'none'; voile.style.transitionDuration = '.7s'; voile.style.opacity = 1;
    const suite = () => { titre.hidden = true; J.finaliser(); J.etat = 'titre'; J.changer('jeu'); voile.style.transitionDuration = '1.8s'; voile.style.opacity = 0; hud.classList.add('vu'); setTimeout(() => { if (J.etat === 'jeu') { if (!E.captive) $('.pc', aide).textContent = 'ZQSD pour marcher, clique et glisse pour regarder, Maj pour courir'; aide.classList.add('vu'); setTimeout(() => aide.classList.remove('vu'), 6500); } }, 1500); };
    ctx.test ? suite() : setTimeout(suite, 750);
  };
  $('#entrer', titre).addEventListener('click', entrer); addEventListener('keydown', (e) => { if (e.code === 'Enter' && J.etat === 'titre' && titre.classList.contains('pret') && cred.hidden && !e.target.closest?.('button')) entrer(); });
  const qualite = (q) => { if (ctx.auto ? q === 'auto' : q === ctx.q.nom) return; if (q === 'auto') { for (const k of ['qualite', 'auto', 'retombe']) efface('bl.' + k); const u = new URL(location.href); u.searchParams.delete('q'); return u.href === location.href ? location.reload() : location.replace(u); } const ok = garde('bl.qualite', q), u = new URL(location.href); for (const b of document.querySelectorAll('[data-q]')) b.setAttribute('aria-pressed', b.dataset.q === q); if (!ok || u.searchParams.has('q')) { u.searchParams.set('q', q); location.replace(u); } else location.reload(); };
  document.addEventListener('click', (e) => { const q = e.target.closest?.('[data-q]'), p = e.target.closest?.('[data-page]'); if (q) qualite(q.dataset.q); if (p) credits(true); });

  // --- pause et crédits
  const son = $('#bSon', pause), ecritSon = () => { son.textContent = mods.son?.muet ? 'Coupé' : 'Activé'; };
  const ecritMesure = () => { const m = ctx.mesure; $('#mesure', pause).textContent = ctx.mobile && m?.ms ? `Sur ce téléphone : ${QUAL.find(([k]) => k === ctx.q.nom)[1]}, ${Math.round(1000 / m.ms)} images par seconde, netteté ${ctx.net.toFixed(1).replace('.', ',')}` : ''; };
  const mettrePause = () => { if (J.etat !== 'jeu') return; J.changer('pause'); ecritSon(); ecritMesure(); pause.hidden = false; hud.classList.remove('vu'); };
  const reprendre = () => { if (J.etat !== 'pause') return; pause.hidden = true; cred.hidden = true; hud.classList.add('vu'); J.changer('jeu'); };
  const credits = async (o) => {
    if (o) { const d = $('#listeCredits', cred); if (!d.childElementCount) { try { for (const [n, L] of await ctx.charge.json('data/interface-credits.json')) { d.append(Object.assign(document.createElement('h3'), { textContent: n })); for (const l of L) d.append(Object.assign(document.createElement('p'), { className: 'petit', textContent: l })); } } catch {} } }
    cred.hidden = !o; cred.scrollTop = 0;
  };
  son.addEventListener('click', () => { ctx.emettre('geste'); mods.son?.couper?.(!mods.son.muet); ecritSon(); });
  const sens = $('#sens', pause); sens.value = E?.sens ?? 1; sens.addEventListener('input', () => { E.sens = +sens.value; garde('bl.sens', sens.value); });
  $('#reprendre', pause).addEventListener('click', reprendre); $('#fermer', cred).addEventListener('click', () => credits(false));
  let tPause = 0;
  ctx.ecouter('touchePause', () => { if (!cred.hidden) return credits(false); if (J.etat === 'jeu') { tPause = performance.now(); mettrePause(); } else if (J.etat === 'pause' && performance.now() - tPause > 250) reprendre(); });

  // --- dialogue : une seule phrase, jamais autre chose
  const tete = () => { const p = mods.pnj, t = p?.tete ?? p?.visage; if (typeof t === 'function') return V.copy(t()); if (t?.isObject3D) return t.getWorldPosition(V); if (t?.isVector3) return V.copy(t); return V.copy(p.position).setY(p.position.y + 1.62); };
  const parler = () => { if (J.etat !== 'jeu') return; J.changer('dialogue'); hud.classList.remove('vu'); J.cadrer(tete); I.dialogue = { t: 0, n: 0, duree: 3, attente: true }; mods.pnj.parler(); };
  ctx.ecouter('parle', ({ nom, texte, duree }) => {
    if (!I.dialogue) { if (J.etat !== 'jeu') return; J.changer('dialogue'); hud.classList.remove('vu'); J.cadrer(tete); }
    const s = $('p', dial); $('strong', dial).textContent = nom || 'MUWWEIZ'; s.replaceChildren(...[...(texte || '').replace(/'/g, '’')].map((c) => Object.assign(document.createElement('span'), { textContent: c }))); // toutes les lettres sont déjà en place : la ligne ne saute pas
    I.dialogue = { t: 0, n: 0, duree: Math.max(1.4, duree || 2.6), lettres: s.children }; I.parle = true; dial.classList.add('vu');
  });
  const finDialogue = () => { I.dialogue = null; dial.classList.remove('vu'); J.relacher(); hud.classList.add('vu'); J.changer('jeu'); };
  const suite = () => { const d = I.dialogue; if (!d?.lettres || d.t < .35) return; if (d.n < d.lettres.length) d.vite = true; else finDialogue(); };
  dial.addEventListener('click', suite); addEventListener('keydown', (e) => { if (J.etat === 'dialogue' && !e.repeat && ['KeyE', 'Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); suite(); } }); ctx.renderer.domElement.addEventListener('mousedown', () => J.etat === 'dialogue' && suite());

  // --- noms
  const etatNom = { rue: null, cand: null, tc: 0, lieu: null, candL: null, tl: 0, vus: new Map() }; let der = 0, chrono = 0, tRue = 0, tLieu = 0;
  const montre = (quoi, texte) => { if (quoi === 'lieu') { lieuTxt.textContent = texte; lieu.classList.remove('vu'); void lieu.offsetWidth; lieu.classList.add('vu'); tLieu = 4.2; } else { rue.textContent = texte; rue.classList.add('vu'); tRue = 4.5; } };
  const nommer = (dt, t) => {
    const p = J.position, N = etatNom, r = noms.rue(p.x, p.z), l = noms.lieu(p.x, p.z);
    if (l !== N.candL) { N.candL = l; N.tl = 0; } else N.tl += dt;
    if (N.tl > .5 && l !== N.lieu) { N.lieu = l; if (l && t - (N.vus.get(l) ?? -1e3) > 75) { N.vus.set(l, t); montre('lieu', l); } }
    if (r !== N.cand) { N.cand = r; N.tc = 0; } else N.tc += dt;
    if (N.tc > .7 && r && r !== N.rue) { N.rue = r; if (r !== l) montre('rue', r); }
  };

  // --- repère vers MUWWEIZ
  const projette = (d) => {
    const m = mods.pnj?.position; if (!m || I.parle || d < 5.5) return rep.classList.remove('vu');
    ctx.camera.updateMatrixWorld(); V.set(m.x, m.y + 2.15, m.z).applyMatrix4(ctx.camera.matrixWorldInverse); const der2 = V.z > -.1; V.applyMatrix4(ctx.camera.projectionMatrix); let x = V.x, y = V.y; if (der2) { x = -x; y = -1; }
    const bx = 1 - 60 / innerWidth, by = 1 - 90 / innerHeight, k = Math.max(Math.abs(x) / bx, Math.abs(y) / by); if (k > 1 || der2) { x /= Math.max(k, 1); y = Math.max(-.35, Math.min(by, y / Math.max(k, 1))); if (der2) x = Math.sign(x || 1) * bx; }
    rep.classList.add('vu'); rep.style.transform = `translate(${((x * .5 + .5) * innerWidth).toFixed(1)}px,${((-y * .5 + .5) * innerHeight).toFixed(1)}px) translate(-50%,-50%)`; const s = Math.round(d) + ' m'; if (repD.textContent !== s) repD.textContent = s;
  };

  I.maj = (dt, t) => {
    if (!J || J.etat === 'charge') return;
    const d = I.dialogue;
    if (d) { d.t += dt; if (d.lettres) { const n = d.lettres.length, vise = d.vite ? n : Math.floor(Math.max(0, d.t - .25) / Math.min(d.duree * .82, n * .075) * n); while (d.n < Math.min(n, vise)) d.lettres[d.n++].className = 'la'; if (d.t > d.duree + 2.4) finDialogue(); } else if (d.t > 3) finDialogue(); }
    if (J.etat !== 'jeu') { E.prendre('action'); return; }
    const p = J.position, m = mods.pnj?.position; let pres = false, dist = 1e9;
    if (m) { const ex = m.x - p.x, ez = m.z - p.z; dist = Math.hypot(ex, ez); const f = (-Math.sin(J.lacet) * ex - Math.cos(J.lacet) * ez) / (dist || 1); pres = dist < 4.4 && Math.abs(m.y - p.y) < 2 && f > .5; }
    I.pres = pres; bParler.classList.toggle('vu', pres); if (E.prendre('action') && pres) { parler(); return; }
    bCourir.classList.toggle('actif', E.courir); projette(dist);
    if (tRue > 0 && (tRue -= dt) <= 0) rue.classList.remove('vu'); if (tLieu > 0 && (tLieu -= dt) <= 0) lieu.classList.remove('vu');
    brume.style.opacity = (J.bord * .85).toFixed(2);
    chrono += dt; if (chrono > .25) { nommer(chrono, t); chrono = 0; }
    der -= dt; if (der <= 0) { der = .07; carte.dessine(p.x, p.z, J.lacet, m && !I.parle ? m : null, bCarte.classList.contains('pliee'), t); }
  };
  I.finaliser = () => { document.fonts?.load('20px "Zen Antique"').catch(() => {}); };
  ctx.ecouter('pret', () => {
    $('.t', titre).style.setProperty('--part', 1); J.etat = 'charge'; J.changer('titre');
    const ouvre = () => { titre.classList.add('pret'); $('.t', titre).classList.add('coupe'); voile.style.opacity = 0; }; ctx.test ? ouvre() : setTimeout(ouvre, 900);
    const e = P.get('ecran'); if (e === 'jeu') entrer(); if (P.has('direct')) entrer();
  });
  Object.assign(I, { entrer, mettrePause, reprendre, credits, parler, finDialogue });
  return I;
}
