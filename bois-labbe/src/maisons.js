// Maisons, commerces, écoles : le centre commercial et les équipements, puis ~1 950 pavillons par pavés à deux niveaux de détail.
import * as THREE from 'three';
import { Tas } from './maisons-geo.js';
import { materiaux } from './maisons-mat.js';
import { centre } from './maisons-centre.js';
import { equipement, eglise } from './maisons-equip.js';
import { maison, cloture } from './maisons-pavillons.js';
const CENTRE = new Set([1679, 1682, 1611, 1854, 1855, 1856, 1857, 1858, 1859, 2254, 2255, 2257]), PAVE = 90;

export async function creer(ctx) {
  const M = ctx.monde, B = M.batiments, [D, mat] = await Promise.all([ctx.charge.json('data/maisons-bati.json'), materiaux(ctx)]), loin = ctx.q.nom === 'bas' ? 24 : ctx.q.nom === 'haut' ? 80 : 42;
  const groupe = new THREE.Group(); groupe.name = 'maisons'; ctx.scene.add(groupe);
  const chaussee = (z) => z === 1 || z === 2, routeDe = (x, z, nx, nz) => { for (let d = 0; d < 45; d += 1.5) if (chaussee(M.zone(x + nx * d, z + nz * d))) return d; return 80; };
  const maille = (T, m, ombre) => { const g = T.geometrie(); if (!g) return null; const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; o.castShadow = ombre; o.receiveShadow = true; if (!ombre) o.renderOrder = 2; return o; };
  const lot = (L, fin) => { const T = new Tas(4096), V = new Tas(256), G = new THREE.Group(); for (const f of L) f(T, V, fin); for (const o of [maille(T, mat.opaque, true), maille(V, mat.clair, false)]) if (o) G.add(o); G.matrixAutoUpdate = false; return G; };
  { const T = new Tas(16384), V = new Tas(1024); centre(ctx, T, V, B); for (const o of [maille(T, mat.opaque, true), maille(V, mat.clair, false)]) if (o) groupe.add(o); }

  const paves = new Map(), dans = (x, z, f) => { const k = Math.floor(x / PAVE) + ',' + Math.floor(z / PAVE); let p = paves.get(k); if (!p) paves.set(k, p = { L: [], x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }); p.L.push(f); return p; }, etend = (p, P) => { for (const [x, z] of P) { p.x0 = Math.min(p.x0, x); p.x1 = Math.max(p.x1, x); p.z0 = Math.min(p.z0, z); p.z1 = Math.max(p.z1, z); } };
  const lum = ctx.lumieres.length; let n = 0;
  for (let i = 0; i < B.length; i++) {
    const b = B[i]; if (CENTRE.has(i) || (['tour', 'barre', 'collectif'].includes(b.cat) && i !== 24)) continue;
    let d = D.b[i]; const eq = i === 24 || i === 609 || (['grand', 'bas'].includes(b.cat) && !(d && d[5]?.length && b.usage === 'Résidentiel')); const cx = b.r.reduce((s, p) => s + p[0], 0) / b.r.length, cz = b.r.reduce((s, p) => s + p[1], 0) / b.r.length;
    if (!d || d[4] < .68) d = [cx, cz, 0, d ? d[3] : '7a6a60', 1, []];
    const f = i === 609 ? eglise(ctx, b) : eq ? equipement(ctx, i, b, routeDe) : maison(ctx, i, b, d, routeDe); etend(dans(cx, cz, f), b.r); if (++n % 250 === 0) await new Promise((r) => setTimeout(r));
  }
  for (const [L, sep] of [[D.rue, false], [D.sep, true]]) for (const s of L) dans((s[0] + s[2]) / 2, (s[1] + s[3]) / 2, cloture(ctx, s, sep));
  // lointain : dalles de 3 × 3 pavés, un seul appel chacune ; les pavés vus de près en sont retirés par plages d'indices
  const PV = [...paves.values()], SUP = new Map(); for (const [k, p] of paves) { const [a, b] = k.split(',').map((v) => Math.floor(v / 3)), c = a + ',' + b; if (!SUP.has(c)) SUP.set(c, []); SUP.get(c).push(p); }
  const plages = (S) => { for (const [o, cle] of S.m) { const g = o.geometry; g.clearGroups(); let d = 0, n = 0; for (const p of S.L) { const [a, b] = p[cle]; if (p.cache) continue; if (n && d + n === a) n += b; else { if (n) g.addGroup(d * 6, n * 6, 0); d = a; n = b; } } if (n) g.addGroup(d * 6, n * 6, 0); o.visible = g.groups.length > 0; } };
  for (const L of SUP.values()) {
    const T = new Tas(8192), V = new Tas(128), S = { L, m: [] };
    for (const p of L) { const a = T.n, b = V.n; for (const f of p.L) f(T, V, false); p.qT = [a, T.n - a]; p.qV = [b, V.n - b]; p.S = S; for (let k = a * 4; k < T.n * 4; k++) { const x = T.p[k * 3], z = T.p[k * 3 + 2]; if (x < p.x0) p.x0 = x; if (x > p.x1) p.x1 = x; if (z < p.z0) p.z0 = z; if (z > p.z1) p.z1 = z; } }
    for (const [o, cle] of [[maille(T, mat.opaque, true), 'qT'], [maille(V, mat.clair, false), 'qV']]) if (o) { o.material = [o.material]; groupe.add(o); S.m.push([o, cle]); } plages(S); if (ctx.test) ctx.maisonsTri = (ctx.maisonsTri || 0) + T.n * 2;
  }
  if (ctx.test) console.log('module maisons détail :', PV.length, 'pavés', ctx.maisonsTri, 'triangles lointains', ctx.lumieres.length - lum, 'lumières de maisons');
  const dist = (p) => { const c = ctx.camera.position; return Math.hypot(Math.max(p.x0 - c.x, 0, c.x - p.x1), Math.max(p.z0 - c.z, 0, c.z - p.z1), Math.max(0, c.y - 30)); }; let att = 0;
  const suivi = (dt) => {
    att -= dt; if (att > 0 && !ctx.test) return; att = .12; let choix = null, dm = loin;
    const touche = new Set(), montre = (p, v) => { if (p.pres) p.pres.visible = v; if (!!p.cache !== v) { p.cache = v; touche.add(p.S); } };
    for (const p of PV) { const d = dist(p), v = p.pres; if (d < loin) { if (v) montre(p, true); else if (ctx.test) { groupe.add(p.pres = lot(p.L, true)); montre(p, true); } else if (d < dm) { dm = d; choix = p; } } else if (v && d > loin + 10) { montre(p, false); if (d > loin + 90) { v.traverse((o) => o.geometry?.dispose()); groupe.remove(v); p.pres = null; } } }
    if (choix) { groupe.add(choix.pres = lot(choix.L, true)); montre(choix, true); } for (const S of touche) plages(S);
  };
  return { maj: suivi, materiaux: mat };
}
