import * as THREE from 'three';
import { chargeur, chargerMonde } from './monde.js';
import * as sol from './sol.js';
import * as batiments from './batiments.js';
import * as maisons from './maisons.js';
import * as arbres from './arbres.js';
import * as mobilier from './mobilier.js';
import * as decor from './decor.js';
import * as pnj from './pnj.js';
import * as ambiance from './ambiance.js';
import * as joueur from './joueur.js';
import * as interfaceJeu from './interface.js';
import * as son from './son.js';
import { niveau, cadence, regulateur, suivi, essai, lit } from './telephone.js';

const MODULES = { sol, batiments, maisons, arbres, mobilier, decor, pnj, joueur, interface: interfaceJeu, son, ambiance };
const NOMS = { sol: 'le sol', batiments: 'les immeubles', maisons: 'les maisons', arbres: 'les arbres', mobilier: 'les rues', decor: 'les lanternes', pnj: 'MUWWEIZ', joueur: 'le joueur', interface: "l'interface", son: 'le son', ambiance: 'la nuit' };
const P = new URLSearchParams(location.search), test = P.has('test');
const mobile = matchMedia('(pointer: coarse)').matches;
const QUALITES = {
  bas: { nom: 'bas', ratio: 1, ombres: 1024, distance: 260, lumieres: 4, post: 1, details: .4 },
  moyen: { nom: 'moyen', ratio: 1.5, ombres: 2048, distance: 420, lumieres: 6, post: 2, details: .7 },
  haut: { nom: 'haut', ratio: 2, ombres: 4096, distance: 700, lumieres: 10, post: 3, details: 1 },
};
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: test });
const N = P.get('q') ? { nom: P.get('q'), auto: false } : mobile && !test ? niveau(renderer.getContext(), 'bl') : { nom: lit('bl.qualite') || (mobile ? 'bas' : 'moyen'), auto: false };
const q = QUALITES[N.nom] || (mobile ? QUALITES.bas : QUALITES.moyen); renderer.resetState();
const rythme = test ? null : cadence(); if (N.auto && q.nom !== 'bas') essai('bl', true);
const ecran = (test && +P.get('ecran')) || Math.min(devicePixelRatio, mobile ? { bas: 2, moyen: 2.5, haut: 3 }[q.nom] : 2); // définition de l'image finale ; la scène, plus petite, est remontée par ambiance-rendu.js
renderer.setPixelRatio(test && !P.has('net') ? 1 : ecran); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.info.autoReset = false;
document.getElementById('jeu').appendChild(renderer.domElement);

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, .08, 3000);
// Azimut de la lune (vu du départ, elle est derrière la Tour Rodin) ; vecteur VERS la lune
const LUNE = new THREE.Vector3(-.498, .407, -.766).normalize();
const ctx = {
  THREE, scene, camera, renderer, q, QUALITES, mobile, test, charge: chargeur(renderer), monde: null, mods: {},
  depart: { x: 34, z: 73, lacet: .59 }, // lacet 0 = vers le nord (-z), positif = vers l'ouest
  pnjPlace: { x: 27.4, z: 63.6 },
  lune: LUNE, uniforms: { uTemps: { value: 0 }, uVent: { value: new THREE.Vector2(.8, .35) }, uLune: { value: LUNE } },
  // Lumières locales (lampadaires, lanternes, braseros, vitrines) : déclarées ici, dessinées par ambiance.js
  lumieres: [], ajouterLumiere(l) { this.lumieres.push({ portee: 12, intensite: 1, couleur: 0xffa040, vacille: 0, ...l }); },
  evenements: new EventTarget(), emettre(n, d) { this.evenements.dispatchEvent(new CustomEvent(n, { detail: d })); }, ecouter(n, f) { this.evenements.addEventListener(n, (e) => f(e.detail)); },
  rendre: null, // ambiance.js peut fournir ctx.rendre = (dt) => {...} (post-traitement)
};
ctx.auto = N.auto; window.__bl = ctx; if (P.has('net')) ctx.echelle = Math.min(1, +P.get('net') / ecran);

let t = 0;
const maj = (dt) => {
  t += dt; ctx.uniforms.uTemps.value = t;
  for (const [n, m] of Object.entries(ctx.mods)) if (m?.maj && !m.casse) { try { m.maj(dt, t); } catch (e) { m.casse = true; console.error('maj ' + n, e); } }
};
const rendre = (dt = .016) => { renderer.info.reset(); ctx.rendre ? ctx.rendre(dt) : renderer.render(scene, camera); };
ctx.avancer = (n = 1, dt = 1 / 30) => { for (let i = 0; i < n; i++) maj(dt); };
ctx.image = () => rendre();

const redim = () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); ctx.emettre('taille', { l: innerWidth, h: innerHeight }); };
addEventListener('resize', redim); addEventListener('orientationchange', () => setTimeout(redim, 400));
renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); const f = () => document.hidden || location.reload(); f(); document.addEventListener('visibilitychange', f); }); // le téléphone peut couper l'image quand l'appli dort

(async () => {
  const txt = document.getElementById('chargeTxt'), voulus = P.get('mods')?.split(',');
  try {
    ctx.monde = await chargerMonde();
    const liste = Object.keys(MODULES).filter((n) => !voulus || voulus.includes(n));
    let fait = 0;
    for (const n of liste) {
      txt.textContent = 'On prépare ' + NOMS[n] + '…'; ctx.emettre('progres', { part: fait++ / liste.length, texte: txt.textContent });
      const t0 = performance.now();
      try { ctx.mods[n] = (await MODULES[n].creer(ctx)) || {}; } catch (e) { console.error('module ' + n, e); }
      if (test) console.log(`module ${n} ${(performance.now() - t0).toFixed(0)} ms`);
      await new Promise((r) => setTimeout(r));
    }
    for (const m of Object.values(ctx.mods)) m.finaliser?.();
    if (!ctx.mods.joueur) { camera.position.set(ctx.depart.x, ctx.monde.hauteur(ctx.depart.x, ctx.depart.z) + 1.7, ctx.depart.z); camera.rotation.set(0, ctx.depart.lacet, 0, 'YXZ'); }
    ctx.pret = true; ctx.emettre('progres', { part: 1, texte: '' }); ctx.emettre('pret'); document.getElementById('chargement')?.remove();
    if (test) return;
    // netteté adaptée à l'appareil : baisse si ça rame, remonte tant que ça tient
    const haut = Math.min(ecran, mobile ? { bas: 1.5, moyen: 1.8, haut: 2.3 }[q.nom] : q.ratio), depart = Math.min(haut, mobile ? { bas: 1.25, moyen: 1.4, haut: 1.6 }[q.nom] : q.ratio), lent = await rythme > 28;
    const suite = N.auto && suivi({ cle: 'bl', nom: q.nom, haut, lent }); ctx.mesure = { note: N.note };
    const regle = regulateur({ depart, haut, lent, appliquer(v) { ctx.net = v; ctx.echelle = v / ecran; ctx.emettre('taille', { l: innerWidth, h: innerHeight }); }, bilan(b) { ctx.mesure.ms = b.m; suite && suite(b); } });
    let avant = performance.now(); if (N.auto) setTimeout(() => essai('bl', false), 6000);
    renderer.setAnimationLoop((now) => { const reel = now - avant, dt = Math.min(.05, reel / 1000); avant = now; maj(dt); rendre(dt); regle(reel); });
  } catch (e) { console.error(e); ctx.erreur = String(e); txt.textContent = 'Le jeu n’a pas pu se charger. Recharge la page.'; }
})();
