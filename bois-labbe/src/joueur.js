// Joueur à la première personne : marche, course, saut, pentes, dalles, collisions, brume du bout du monde ; caméra du titre et des dialogues.
import * as THREE from 'three';
import { Entrees } from './joueur-entrees.js';
import { brumeDuBord } from './joueur-brume.js';

const OEIL = 1.7, RAYON = .33, MARCHE = 2.6, COURSE = 5.5, SAUT = 3.7, GRAVITE = 11.5;
// plan du titre : [x, z, hauteur, lacet°, tangage°] de départ et d'arrivée, aller-retour très lent
const TITRE = { duree: 52, large: { de: [37, 78.5, 1.9, 46, 9.5], a: [34, 72, 2.7, 43, 8], fov: 50 }, haut: { de: [36.5, 78, 1.9, 34.5, 5], a: [34, 72.5, 2.6, 33, 3.5], fov: 66 } };
const borne = (x, a, b) => Math.min(b, Math.max(a, x)), rad = Math.PI / 180, doux = (dt, k) => 1 - Math.exp(-dt * k);
const versAngle = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };

export async function creer(ctx) {
  const { camera, monde, depart } = ctx, P = new URLSearchParams(location.search);
  const J = { etat: ctx.test && !P.has('ecran') ? 'vue' : 'charge', position: new THREE.Vector3(depart.x, 0, depart.z), lacet: depart.lacet, tangage: .05, vitesse: new THREE.Vector3(), allure: 0, enLAir: false, bord: 0, fov: 68, reglages: { sens: 1 } };
  const E = J.entrees = new Entrees(ctx.renderer.domElement, ctx), pos = J.position, vit = J.vitesse, calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let yVue = 0, vy = 0, phase = 0, amp = 0, creux = 0, dernierPas = 0, cible = null, fovDial = 0, tTitre = 0, chute = 0;
  try { J.reglages.sens = +localStorage.getItem('bl.sens') || 1; } catch {} E.sens = J.reglages.sens;
  const brume = brumeDuBord(ctx);

  // sol accessible depuis la hauteur des pieds : sur une dalle, ou dessous ; + bordures de trottoir si le module « sol » les fournit
  const sol = (x, z, y) => { const h = monde.hauteur(x, z, y), s = ctx.mods.sol?.hauteur?.(x, z, y); return s === undefined || s === null || Number.isNaN(s) ? h : Math.abs(s - h) < .6 ? s : Math.abs(s) < .4 ? h + s : h; };
  J.sol = sol;
  const matiere = (x, z, y) => { if (y > monde.hauteurTerrain(x, z) + .3) return 'dalle'; try { const m = ctx.mods.sol?.matiere?.(x, z); if (m !== undefined && m !== null) return m; } catch {} return monde.zone(x, z); };

  J.placer = (x, z, lacet = J.lacet / rad, tangage = 3) => { pos.set(x, 1e4, z); pos.y = sol(x, z, 1e9); monde.collisions.resoudre(pos, RAYON, pos.y); pos.y = yVue = sol(pos.x, pos.z, pos.y + .5); vit.set(0, 0, 0); vy = 0; J.enLAir = false; J.lacet = lacet * rad; J.tangage = tangage * rad; };
  J.changer = (etat) => {
    if (etat === J.etat) return; const avant = J.etat; J.etat = etat; E.actif = etat === 'jeu';
    if (etat !== 'jeu') { E.vider(); } else { E.coups = {}; if (avant !== 'dialogue') E.capturer(); }
    if (etat === 'pause' || etat === 'titre') E.liberer();
    ctx.emettre('etat', { etat, avant });
  };
  J.cadrer = (f) => { cible = f; }; J.relacher = () => { cible = null; };

  // champ de vision : vertical fixe, adapté aux écrans très larges et au portrait
  const champ = () => { const a = camera.aspect; J.fov = a < 1 ? borne(78 + (.75 - a) * 22, 78, 86) : a > 1.9 ? 58 : 66; };
  const mettreFov = (f) => { if (Math.abs(camera.fov - f) > .01) { camera.fov = f; camera.updateProjectionMatrix(); } };
  champ(); ctx.ecouter('taille', champ);
  document.addEventListener('visibilitychange', () => { if (document.hidden && J.etat === 'jeu') ctx.emettre('touchePause', { cache: true }); });

  function bouger(dt) {
    const fige = J.etat !== 'jeu', m = fige ? { x: 0, y: 0 } : E.marche, veut = Math.hypot(m.x, m.y), court = !fige && E.course && m.y > .1;
    if (!fige) {
      const [rx, ry] = E.regard(dt); J.lacet -= rx; J.tangage = borne(J.tangage - ry, -1.35, 1.35);
      if (E.prendre('saut') && !J.enLAir) { vy = SAUT; J.enLAir = true; chute = pos.y; ctx.emettre('saut', { x: pos.x, z: pos.z }); }
    }
    if (E.courir && veut < .05) E.courir = false;
    J.court = court;
    const s = Math.sin(J.lacet), c = Math.cos(J.lacet), v = (court ? COURSE : MARCHE) * (m.y < -.1 ? .78 : 1);
    // pente : on ralentit en montant
    const hx = pos.x + vit.x * .25, hz = pos.z + vit.z * .25, l = Math.hypot(vit.x, vit.z) * .25, pente = l > .1 ? (sol(hx, hz, pos.y) - pos.y) / l : 0, frein = 1 / (1 + Math.max(0, Math.min(pente, 1.5)) * .9);
    const vx = (m.x * c - m.y * s) * v * frein, vz = (-m.x * s - m.y * c) * v * frein, k = J.enLAir ? 1.6 : veut > .05 ? 9 : 12;
    vit.x += (vx - vit.x) * doux(dt, k); vit.z += (vz - vit.z) * doux(dt, k);
    // bout du monde : la brume freine puis repousse
    J.bord = 0;
    for (const a of ['x', 'z']) { const d = Math.abs(pos[a]), b = borne((d - 600) / 36, 0, 1), sg = Math.sign(pos[a]); if (b > 0) { J.bord = Math.max(J.bord, b); if (vit[a] * sg > 0) vit[a] *= 1 - doux(dt, 14 * b * b); vit[a] -= sg * b * b * 7 * dt; } }
    const pasNb = Math.max(1, Math.ceil(Math.hypot(vit.x, vit.z) * dt / .14)), x0 = pos.x, z0 = pos.z;
    for (let i = 0; i < pasNb; i++) { pos.x = borne(pos.x + vit.x * dt / pasNb, -639, 639); pos.z = borne(pos.z + vit.z * dt / pasNb, -639, 639); monde.collisions.resoudre(pos, RAYON, pos.y); }
    if (dt > 0) { const rx = (pos.x - x0) / dt, rz = (pos.z - z0) / dt; if (rx * rx + rz * rz < vit.x * vit.x + vit.z * vit.z) { vit.x += (rx - vit.x) * .6; vit.z += (rz - vit.z) * .6; } } // un mur mange l'élan, sans coller
    // hauteur
    const g = sol(pos.x, pos.z, pos.y);
    if (!J.enLAir && g < pos.y - .6) { J.enLAir = true; vy = 0; chute = pos.y; }
    if (J.enLAir) {
      vy = Math.max(vy - GRAVITE * dt, -9); pos.y += vy * dt; chute = Math.max(chute, pos.y);
      if (pos.y <= g && vy <= 0) { const f = borne((chute - g) / 2.5, .12, 1); pos.y = g; J.enLAir = false; creux = -.05 - .16 * f; ctx.emettre('pas', { x: pos.x, y: pos.y, z: pos.z, matiere: matiere(pos.x, pos.z, pos.y), force: .8 + f, saut: true }); }
      yVue = pos.y;
    } else { pos.y = g; yVue += (g - yVue) * doux(dt, g > yVue ? 13 : 11); yVue = borne(yVue, g - .45, g + .5); } // marches et bordures lissées
    creux += (0 - creux) * doux(dt, 9);
    // balancement de la tête, un pas = un demi-cycle
    const va = J.allure = Math.hypot(pos.x - x0, pos.z - z0) / (dt || 1), foulee = .62 + .17 * va; amp += ((J.enLAir ? 0 : borne(va / MARCHE, 0, 1.7)) - amp) * doux(dt, 8);
    phase += va * dt / foulee * Math.PI; const n = Math.floor(phase / Math.PI); if (n !== dernierPas) { dernierPas = n; if (va > .6 && !J.enLAir) ctx.emettre('pas', { x: pos.x, y: pos.y, z: pos.z, matiere: matiere(pos.x, pos.z, pos.y), force: court ? 1.15 : .75, gauche: n & 1 }); }
  }

  const V = new THREE.Vector3();
  J.maj = (dt, t) => {
    if (J.etat === 'charge') return;
    if (J.etat === 'titre' || J.etat === 'entree') {
      tTitre += dt; const p = camera.aspect < 1 ? TITRE.haut : TITRE.large, u = .5 - .5 * Math.cos(tTitre / TITRE.duree * Math.PI), m = p.de.map((a, i) => a + (p.a[i] - a) * u);
      camera.position.set(m[0], monde.hauteur(m[0], m[1]) + m[2], m[1]); camera.rotation.set((m[4] + .25 * Math.sin(t * .31)) * rad, (m[3] + .3 * Math.sin(t * .23)) * rad, 0, 'YXZ'); mettreFov(p.fov); return;
    }
    if (J.etat !== 'pause' && J.etat !== 'vue') bouger(dt);
    if (cible) { // regard posé sur un visage
      const c = V.copy(typeof cible === 'function' ? cible() : cible), ex = c.x - pos.x, ez = c.z - pos.z, d = Math.max(.6, Math.hypot(ex, ez)), k = doux(dt, 3.4);
      J.lacet += versAngle(J.lacet, Math.atan2(-ex, -ez)) * k; J.tangage += (Math.atan2(c.y - .13 - (yVue + OEIL), d) - J.tangage) * k;
      const f = borne(2 * Math.atan(Math.max(.62, .36 / camera.aspect) / d) / rad, 24, J.fov); fovDial += (f - J.fov - fovDial) * doux(dt, 2.6);
    } else fovDial += (0 - fovDial) * doux(dt, 4);
    const a = calme ? 0 : amp, bx = Math.sin(phase) * .013 * a, by = (Math.cos(phase * 2) - 1) * .5 * .030 * a + creux, s = Math.sin(J.lacet), c = Math.cos(J.lacet);
    camera.position.set(pos.x + bx * c, yVue + OEIL + by, pos.z - bx * s); camera.rotation.set(J.tangage + Math.sin(phase * 2) * .0016 * a, J.lacet, -Math.sin(phase) * .0022 * a, 'YXZ');
    J.elan = (J.elan || 0) + ((J.court && J.allure > 3.5 ? 1 : 0) - (J.elan || 0)) * doux(dt, 4); mettreFov(J.fov + fovDial + J.elan * 4);
    brume.maj(pos, t);
  };
  J.finaliser = () => J.placer(depart.x, depart.z, depart.lacet / rad, 4);
  return J;
}
