// MUWWEIZ : le seul personnage. Il regarde le joueur qui approche et ne dit qu'une phrase.
import * as THREE from 'three';
import { matieres } from './pnj-matieres.js';
import { effets } from './pnj-effets.js';
import { lanterne } from './pnj-lanterne.js';
import { DUREE, VISEMES } from './pnj-paroles.js';

const NOM = 'MUWWEIZ', REPLIQUE = "Bienvenue au Bois-l'Abbé", SON = 'son/pnj-bienvenue.mp3';
const borne = THREE.MathUtils.clamp, doux = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const amorti = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));

export async function creer(ctx) {
  const { x, z } = ctx.pnjPlace, y = ctx.monde.hauteur(x, z), dep = ctx.depart, cap = Math.atan2(dep.x - x, dep.z - z); // le modèle regarde vers +z
  const groupe = new THREE.Group(); groupe.name = 'pnj'; groupe.position.set(x, y, z); groupe.rotation.y = cap; ctx.scene.add(groupe);
  const v = ctx.uniforms.uVent.value, vent = new THREE.Vector2(v.x * Math.cos(cap) - v.y * Math.sin(cap), v.x * Math.sin(cap) + v.y * Math.cos(cap)); // vent dans le repère du personnage
  const [gltf, M] = await Promise.all([ctx.charge.modele('models/pnj-muwweiz.glb'), matieres(ctx, vent)]);
  const corps = gltf.scene; groupe.add(corps); let visage = null; const os = {};
  corps.traverse((o) => {
    if (o.isBone) os[o.name.replace(/^Bip01[_ ]?/, '').replace(/[_ ]/g, '')] = o;
    if (!o.isMesh) return;
    const n = o.name.replace(/_\d+$/, ''), g = o.geometry; o.material = M[n] || M.habits; o.castShadow = n !== 'yeux'; o.receiveShadow = true; o.frustumCulled = false;
    if (n === 'tissu') { g.setAttribute('aInfos', g.attributes.color); g.setAttribute('aType', g.attributes.uv1); }
    g.deleteAttribute('color'); if (n === 'peau') visage = o;
  });
  const mx = new THREE.AnimationMixer(corps), act = mx.clipAction(gltf.animations[0]); act.play(); mx.setTime(0); groupe.updateMatrixWorld(true);

  // pieds exactement au sol : le terrain n'est pas plat, chaque jambe suit sa hauteur (écart faible, on incline à peine)
  const hG = (lx, lz) => { const p = groupe.localToWorld(new THREE.Vector3(lx, 0, lz)); return ctx.monde.hauteur(p.x, p.z) - y; };
  const pente = new THREE.Vector2(borne((hG(.12, 0) - hG(-.12, 0)) / .24, -.12, .12), borne((hG(0, .1) - hG(0, -.1)) / .2, -.12, .12)); corps.position.y = (hG(.12, .03) + hG(-.13, .0)) / 2 - .004; corps.rotation.set(-Math.atan(pente.y) * .6, 0, Math.atan(pente.x) * .6);

  // os tournés en repère du personnage, après l'animation
  const qP = new THREE.Quaternion(), qG = new THREE.Quaternion(), qT = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  const tourner = (b, rx, ry, rz = 0) => { if (!b) return; b.parent.getWorldQuaternion(qP); groupe.getWorldQuaternion(qG); eu.set(rx, ry, rz); qT.setFromEuler(eu); qP.invert().multiply(qG).multiply(qT); qG.invert(); b.parent.getWorldQuaternion(qT); qP.multiply(qG).multiply(qT); b.quaternion.premultiply(qP); b.updateMatrixWorld(true); };
  const tete = os.Head, yeuxOs = [os.LEye, os.REye], reposT = tete.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(groupe.getWorldQuaternion(new THREE.Quaternion())); // tête → avant du personnage
  const T = new THREE.Vector3(), H = new THREE.Vector3(), F = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();

  // lumière chaude côté joueur : la lune est derrière lui
  const lan = lanterne(ctx), lx = .80, lz = .42; lan.groupe.position.set(lx, hG(lx, lz), lz); lan.groupe.rotation.y = -.35; groupe.add(lan.groupe); groupe.updateMatrixWorld(true);
  const foyer = lan.groupe.localToWorld(lan.foyer.clone()), G = new THREE.Vector3();
  ctx.ajouterLumiere({ x: foyer.x, y: foyer.y, z: foyer.z, couleur: 0xff8a3a, portee: 11, intensite: .24, vacille: .22 });
  const col = ctx.monde.collisions; col.cercle(x, z, .4, y - 1, y + 2.3); lan.groupe.getWorldPosition(G); col.cercle(G.x, G.z, .10, y - 1, y + 2.3);

  const fx = effets(ctx, M.uFeu, vent); groupe.add(fx.braises, fx.fumee); ctx.scene.add(fx.yeux); const oeils = [0, 1].map((i) => ({ p: new THREE.Vector3(), cote: new THREE.Vector3() }));

  // --- visage ---
  const dico = visage.morphTargetDictionary, inf = visage.morphTargetInfluences, idx = (n) => Object.entries(dico).find(([k]) => k.includes(n))?.[1] ?? -1;
  const F_ = Object.fromEntries(['PP', 'FF', 'DD', 'nn', 'aa', '11_E', '12_I', '13_O', '14_U', 'BrowDownLeft', 'BrowDownRight', 'BrowInnerUp', 'EyeBlinkLeft', 'EyeBlinkRight', 'LookDownLeft', 'LookDownRight', 'LookUpLeft', 'LookUpRight', 'SquintLeft', 'SquintRight', 'JawOpen', 'SmileLeft', 'SmileRight'].map((n) => [n.replace(/^\d+_/, ''), idx(n)]));
  const forme = (n, val) => { const i = F_[n]; if (i >= 0) inf[i] = val; };
  const E = { yaw: 0, tan: 0, oy: 0, op: 0, feu: .35, att: 0, parle: -1, cligne: 1.2, tc: -1, sac: 0, sx: 0, sy: 0, geste: 0, sourire: 0 };
  const position = new THREE.Vector3(x, y, z), pTete = new THREE.Object3D(); pTete.position.set(0, .085, .06); // milieu du visage
  const cible = new THREE.Vector3(); tete.add(pTete); tete.updateMatrixWorld(true); { const p = yeuxOs[0].getWorldPosition(new THREE.Vector3()).add(yeuxOs[1].getWorldPosition(new THREE.Vector3())).multiplyScalar(.5); p.y -= .03; pTete.position.copy(tete.worldToLocal(p)); }
  const reglages = { feuRepos: .50, feuParle: .85, suivi: 9 };

  const parler = () => {
    if (E.parle >= 0) return false;
    E.parle = 0; E.dit = false; ctx.emettre('parle', { nom: NOM, texte: REPLIQUE, duree: DUREE, son: SON }); return true;
  };

  function maj(dt, t) {
    dt = Math.min(dt, .1); const cam = ctx.camera.position, d = Math.hypot(cam.x - x, cam.z - z), loin = d > 90; groupe.visible = d < 260; fx.yeux.visible = groupe.visible && !loin; if (d > 260) return;
    mx.update(dt); lan.maj(t, dt); groupe.updateMatrixWorld(true);
    if (E.parle >= 0) { E.parle += dt; if (E.parle > DUREE + .9) E.parle = -1; }
    const p = E.parle, dit = p >= 0;

    // --- attention : tête puis yeux vers le joueur ---
    E.att = amorti(E.att, dit ? 1 : 1 - doux(reglages.suivi - .8, reglages.suivi + 1.2, d), 2.6, dt);
    tete.getWorldPosition(H); H.y += .10; Q.copy(tete.getWorldQuaternion(Q)).multiply(reposT); F.set(0, 0, 1).applyQuaternion(Q); // avant réel de la tête, animation comprise
    groupe.getWorldQuaternion(qG).invert(); F.applyQuaternion(qG); const y0 = Math.atan2(F.x, F.z), p0 = Math.asin(borne(F.y, -1, 1));
    T.copy(cam).sub(H).applyQuaternion(groupe.getWorldQuaternion(Q2).invert()); const yc = Math.atan2(T.x, T.z), pc = Math.atan2(T.y, Math.hypot(T.x, T.z)), arriere = 1 - doux(1.75, 2.35, Math.abs(yc)), at = E.att * arriere;
    const flane = Math.sin(t * .21) * .10 + Math.sin(t * .093 + 2) * .12; // au repos le regard dérive lentement
    const vy = (borne(yc, -1.05, 1.05) * .86 - y0) * at + flane * (1 - at), vp = (borne(pc, -.42, .38) * .8 - p0 - .035) * at - .05 * (1 - at);
    E.yaw = amorti(E.yaw, vy, dit ? 5 : 3.2, dt); E.tan = amorti(E.tan, vp, dit ? 5 : 3.2, dt);
    // --- geste d'accueil : avant-bras droit qui s'ouvre, légère inclinaison ---
    const g = dit ? doux(.0, .85, p) * (1 - doux(DUREE + .05, DUREE + .85, p)) : 0, salut = dit ? doux(.05, .45, p) * (1 - doux(.55, 1.15, p)) : 0; E.geste = g;
    const res = Math.sin(t * 1.35), ins = res * .5 + .5; // respiration
    tourner(os.Spine1, -.010 * ins + .045 * salut + .012 * Math.sin(t * .31), .012 * Math.sin(t * .27 + 1)); tourner(os.Spine2, -.012 * ins + .03 * salut, E.yaw * .10);
    tourner(os.LClavicle, 0, 0, .014 * ins); tourner(os.RClavicle, 0, 0, -.014 * ins - .03 * g);
    tourner(os.Neck, -E.tan * .38 + .06 * salut, E.yaw * .38); tourner(tete, -E.tan * .62 + .075 * salut + (dit ? .02 * Math.sin(p * 5.1) : 0), E.yaw * .52, .035 * Math.sin(t * .37) + (dit ? -.05 * g : 0));
    if (g > .001) { const s = g + .03 * Math.sin(p * 3) * g; tourner(os.RUpperArm, -.30 * s, .10 * s, -.10 * s); tourner(os.RForearm, -.92 * s, -.42 * s, 0); tournerAxe(os.RHand, os.RForearm, -1.15 * s); tourner(os.RHand, .10 * s, -.18 * s, -.22 * s); for (const f of ['1', '2', '3', '4']) tourner(os['RFinger' + f], 0, 0, 0); }

    // --- yeux : visent la caméra, petites saccades ; clignements ---
    if ((E.sac -= dt) < 0) { E.sac = .5 + Math.random() * 2.2; E.sx = (Math.random() - .5) * .035; E.sy = (Math.random() - .5) * .022; if (Math.random() < .12 && E.cligne > .4) E.cligne = .02; }
    Q.copy(tete.getWorldQuaternion(Q)).multiply(reposT); Q2.copy(Q).invert(); let bas = 0;
    yeuxOs.forEach((b, i) => {
      b.getWorldPosition(H); T.copy(cam).sub(H).applyQuaternion(Q2); let ey = Math.atan2(T.x, T.z), ep = Math.atan2(T.y, Math.hypot(T.x, T.z)); const hors = 1 - doux(.75, 1.2, Math.abs(ey));
      ey = borne(ey, -.50, .50) * at * hors + E.sx + flane * .8 * (1 - at); ep = borne(ep, -.32, .28) * at * hors + E.sy - .04 * (1 - at); if (!i) { E.oy = amorti(E.oy, ey, 16, dt); E.op = amorti(E.op, ep, 16, dt); } bas = E.op;
      const conv = ey - (i ? E.eyG : ey); if (!i) E.eyG = ey; b.parent.getWorldQuaternion(qP); eu.set(-E.op, E.oy + conv, 0); qT.setFromEuler(eu); qG.copy(Q).multiply(qT).multiply(Q2); b.quaternion.premultiply(qP.clone().invert().multiply(qG).multiply(qP)); b.updateMatrixWorld(true);
      const o = oeils[i]; o.p.set(0, 0, 1).applyQuaternion(qG.multiply(Q)).multiplyScalar(.0125).add(H); o.cote.set(i ? -1 : 1, .25, -.55).applyQuaternion(Q);
    });
    if ((E.cligne -= dt) < 0 && E.tc < 0) { E.tc = 0; E.cligne = 1.8 + Math.random() * 4.2; if (Math.random() < .18) E.cligne = .28; }
    let c = 0; if (E.tc >= 0) { E.tc += dt; c = E.tc < .07 ? E.tc / .07 : 1 - (E.tc - .07) / .13; if (E.tc > .20) { E.tc = -1; c = 0; } } if (E.forceCligne != null) c = E.forceCligne;
    const intense = dit ? doux(0, .5, p) * (1 - doux(DUREE + .2, DUREE + .9, p)) : 0, tb = borne(-bas * 2.4, 0, .75), th = borne(bas * 2.2, 0, .7);
    forme('EyeBlinkLeft', Math.max(c, .05)); forme('EyeBlinkRight', Math.max(c, .05)); forme('LookDownLeft', tb * (1 - c)); forme('LookDownRight', tb * (1 - c)); forme('LookUpLeft', th * (1 - c)); forme('LookUpRight', th * (1 - c));
    forme('SquintLeft', .16 + .10 * intense); forme('SquintRight', .16 + .10 * intense); forme('BrowDownLeft', .22 - .12 * intense); forme('BrowDownRight', .22 - .05 * intense); forme('BrowInnerUp', .25 * salut + .10 * intense);
    const fin = dit ? doux(DUREE * .7, DUREE + .1, p) * (1 - doux(DUREE + .5, DUREE + .9, p)) : 0; forme('SmileLeft', .07 + .10 * intense + .16 * fin); forme('SmileRight', .10 + .12 * intense + .20 * fin);
    // --- lèvres : formes de bouche calées sur la voix ---
    let m = 0; for (const n of ['PP', 'FF', 'DD', 'nn', 'aa', 'E', 'I', 'O', 'U']) { let w = 0; if (dit) for (const [t0, k, f] of VISEMES) if (k === n) { const i = VISEMES.findIndex((q) => q[0] === t0), av = VISEMES[i - 1]?.[0] ?? t0 - .12, ap = VISEMES[i + 1]?.[0] ?? t0 + .22; w = Math.max(w, f * (p < t0 ? doux(Math.max(av, t0 - .16), t0, p) : 1 - doux(t0 + .015, Math.min(ap, t0 + .26), p))); } E['v' + n] = amorti(E['v' + n] || 0, w, 38, dt); forme(n, E['v' + n]); m = Math.max(m, E['v' + n]); }
    forme('JawOpen', .05 * m);

    M.uFeu.value = E.feu = amorti(E.feu, (reglages.feuRepos + .14 * E.att) * (.90 + .10 * Math.sin(t * 2.1) + .05 * Math.sin(t * 7.3)) + (reglages.feuParle - reglages.feuRepos) * intense, 5, dt);
    oeils.forEach((o) => { o.p.applyMatrix4(ID); }); fx.yeux.material.uniforms.uVis.value = 1 - doux(.4, .95, c); if (!loin) fx.maj(dt, oeils);
    cible.copy(H);
  }
  const ID = new THREE.Matrix4(), AX = new THREE.Vector3();
  // torsion de la main autour de l'axe de l'avant-bras (paume vers le haut)
  function tournerAxe(b, dep2, a) { dep2.getWorldPosition(AX); b.getWorldPosition(T); AX.subVectors(T, AX).normalize(); qT.setFromAxisAngle(AX, a); b.parent.getWorldQuaternion(qP); b.quaternion.premultiply(qP.clone().invert().multiply(qT).multiply(qP)); b.updateMatrixWorld(true); }

  return { maj, position, nom: NOM, replique: REPLIQUE, parler, tete: pTete, voix: SON, groupe, lanterne: lan, reglages, etat: E, os };
}
