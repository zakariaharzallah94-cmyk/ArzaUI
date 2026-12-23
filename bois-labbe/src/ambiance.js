// Lumière, ombres, ciel, brume et image finale.
import * as THREE from 'three';
import { U, creerBrancher } from './ambiance-glsl.js';
import { creerOmbres } from './ambiance-ombres.js';
import { cuire } from './ambiance-cuisson.js';
import { creerCiel } from './ambiance-ciel.js';
import { creerLampes, creerHalos, creerPoussieres } from './ambiance-effets.js';
import { creerRendu, halfFloatOk } from './ambiance-rendu.js';

const vers = (lacet, haut) => { const a = lacet * Math.PI / 180, b = haut * Math.PI / 180; return new THREE.Vector3(-Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)); };

export async function creer(ctx) {
  const { scene, camera, renderer, q, monde } = ctx;
  U.uAmbLune.value.copy(vers(28.6, 16)); ctx.lune.copy(vers(28.6, 23)); U.uAmbDir.value.copy(ctx.lune);
  const reglages = { exposition: .8, brume: 1, eclat: .5, saturation: 1.06, vignette: .30, rayons: 1, lueur: 1, halos: 1, occlusion: .95, lune: 4.2, ciel: 1, lampes: 1 };
  const ciel = await creerCiel(ctx), ombres = creerOmbres(ctx), lampes = creerLampes(ctx), halos = creerHalos(), pouss = creerPoussieres(ctx), brancher = creerBrancher(q);
  const hemi = new THREE.HemisphereLight(0x4a6cb8, 0x221c30, 1); scene.add(hemi);
  const LUNE = new THREE.Color(1, .125, .062), JOUR = new THREE.Color(1, .97, .92);
  let rendu = null, jour = false; const dern = new THREE.Vector3(1e9, 0, 0);
  const regler = () => {
    const j = jour ? 1 : 0; U.uAmbJour.value = j; ombres.lumieres[0].color.copy(jour ? JOUR : LUNE); ombres.lumieres[0].intensity = jour ? 3.2 : reglages.lune;
    hemi.color.set(jour ? 0xffffff : 0x4a6cb8); hemi.groundColor.set(jour ? 0x8a8580 : 0x221c30); hemi.intensity = jour ? 1.5 : .98 * reglages.ciel; scene.environmentIntensity = jour ? .5 : 1.25 * reglages.ciel;
    U.uAmbLampe.value = jour ? 0 : reglages.lampes; U.uAmbBrume.value.set(.0009 * reglages.brume, .0042 * reglages.brume, 7.5, U.uAmbBrume.value.w); U.uAmbNappe.value = .045 * reglages.brume;
  };
  const objets = (o) => { ombres.classer(o); for (const m of Array.isArray(o.material) ? o.material : [o.material]) brancher(m); };
  const module = {
    reglages, brancher, regler, U, ombres,
    brancherObjet(r) { r.updateMatrixWorld(true); r.traverse(objets); ombres.tout(); },
    modeControle(v = true) { jour = !!v; regler(); return jour; },
    // à rappeler si des lampes sont ajoutées après coup
    recuire() { const c = cuire(ctx); U.uAmbLum.value = c.lum; U.uAmbVol.value = c.vol; lampes.remplir(c.liste); halos.remplir(c.liste); module.lampes = c.liste.length; },
    finaliser() {
      const t0 = performance.now(); if (ctx.test && ctx.essaiLampes !== false && !ctx.lumieres.length) essai(ctx);
      scene.updateMatrixWorld(true); scene.traverse(objets); module.recuire(); scene.environment = ciel.reflets(); regler();
      if (halfFloatOk(renderer)) { rendu = creerRendu(ctx, { ombres, halos, reglages }); renderer.toneMapping = THREE.NoToneMapping; } else { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; console.warn('ambiance : rendu simple (pas de demi-flottants)'); }
      ctx.rendre = rendre; module.rendu = rendu; if (ctx.test) console.log(`module ambiance finaliser ${(performance.now() - t0).toFixed(0)} ms, ${module.lampes} lampes`);
    },
    maj(dt, t) { U.uAmbTemps.value = t; ciel.vent.value.set(t * .00085, t * .00034); },
  };
  let solY = null;
  const rendre = (dt = .016) => {
    camera.updateMatrixWorld(); const p = camera.position, saut = dern.distanceTo(p) > 7; dern.copy(p);
    const s = monde.hauteur(p.x, p.z); solY = solY === null || saut ? s : solY + (s - solY) * Math.min(1, dt * .8); U.uAmbBrume.value.w = solY; pouss.m.uniforms.uSolY.value = solY - .3; pouss.m.uniforms.uPx.value = renderer.domElement.height * .5;
    ombres.suivre(camera, saut); lampes.suivre(p, dt, U.uAmbTemps.value, saut); rendu ? rendu.rendre(dt) : renderer.render(scene, camera);
  };
  ctx.ecouter('ombres', () => ombres.tout()); return module;
}

// Lampes et sphères d'essai tant que les autres modules n'en déclarent pas (contrôle seulement)
function essai(ctx) {
  const y = (x, z) => ctx.monde.hauteur(x, z), L = [], R = ctx.monde.routes; let reste = 0;
  for (const r of R) for (let i = 0; i + 1 < r.l.length; i++) { const [a, b] = [r.l[i], r.l[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = reste; s < d; s += 27) { const k = s / d, nx = -(b[1] - a[1]) / d, nz = (b[0] - a[0]) / d, e = (r.w || 6) / 2 + 1.2, x = a[0] + (b[0] - a[0]) * k + nx * e, z = a[1] + (b[1] - a[1]) * k + nz * e; if (Math.abs(x) < 640 && Math.abs(z) < 640 && ctx.monde.zone(x, z) !== 7) L.push([x, z]); } reste = 27 - ((d - reste) % 27); }
  const mat = new THREE.MeshStandardMaterial({ color: 0x17171d, roughness: .5, metalness: .6 }), feu = new THREE.MeshStandardMaterial({ color: 0x110a06, emissive: 0xff9a3d, emissiveIntensity: 5 });
  const M = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .07, 3.4, 8), mat, L.length), F = new THREE.InstancedMesh(new THREE.BoxGeometry(.32, .46, .32), feu, L.length), m = new THREE.Matrix4(); M.castShadow = true;
  L.forEach(([x, z], i) => { M.setMatrixAt(i, m.makeTranslation(x, y(x, z) + 1.7, z)); F.setMatrixAt(i, m.makeTranslation(x, y(x, z) + 3.4, z)); ctx.ajouterLumiere({ x, y: y(x, z) + 3.4, z, couleur: 0xff9a3d, portee: 14, intensite: 1, vacille: .4 }); }); ctx.scene.add(M, F);
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.45, 40, 24), new THREE.MeshStandardMaterial({ color: i < 3 ? 0xb8b0a6 : 0x20242c, roughness: [.9, .5, .15, .08, .3][i], metalness: i === 4 ? 1 : 0 })); s.position.set(37 - i * 1.1, y(37 - i * 1.1, 45) + .5, 45 + i * .3); s.castShadow = s.receiveShadow = true; ctx.scene.add(s); }
}
