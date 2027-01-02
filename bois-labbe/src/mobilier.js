// Mobilier urbain : voitures garées, barrières à croix, potelets, lampadaires, panneaux, plaques de rue, abribus, bacs, clôtures…
import * as THREE from 'three';
import { Forme, FIXES, CLOTURE, HAUT, barriere, potelet, sphere, lampe } from './mobilier-formes.js';
import { matieres } from './mobilier-mat.js';
const { Matrix4, Vector3, Color } = THREE, RAD = Math.PI / 180;
const PEINTURES = [0x0b0c0e, 0x3b3f44, 0x8d9296, 0xc9c8c2, 0x101d3a, 0x5a0d10, 0x6e6552, 0x27435f, 0x1f3a2c, 0x55200f], LOIN = [1, 1, 2, 3, 4, 3, 6];

export async function creer(ctx) {
  const { scene, camera, monde, q } = ctx, H = (x, z) => monde.hauteur(x, z), col = monde.collisions;
  const [P, J, brut, mat] = await Promise.all([ctx.charge.json('data/mobilier-places.json'), ctx.charge.json('data/mobilier-atlas.json'), ctx.charge.binaire('data/mobilier-autos.bin'), matieres(ctx)]);
  const reglages = { portee: { bas: 100, moyen: 180, haut: 280 }[q.nom] || 180, autoPres: { bas: 8, moyen: 15, haut: 24 }[q.nom] || 15, autoMoyen: { bas: 32, moyen: 55, haut: 90 }[q.nom] || 55, piecePres: { bas: 14, moyen: 26, haut: 40 }[q.nom] || 26, lampes: 1 };
  // couloir du premier regard laissé libre : 34 m devant le départ, 3,2 m de part et d'autre
  const dep = ctx.depart || { x: 34, z: 73, lacet: .59 }, ax = -Math.sin(dep.lacet), az = -Math.cos(dep.lacet);
  const gene = (x, z, r = 0) => { const u = (x - dep.x) * ax + (z - dep.z) * az, v = Math.abs((z - dep.z) * ax - (x - dep.x) * az); return (u > -r && u < 34 + r && v < 3.2 + r) || Math.hypot(x - dep.x, z - dep.z) < 2 + r; };
  const LARGE = { autos: 2.1, barrieres: .95, abribus: 2.2, tri: .9, bacs: .7, bancs: .9, affiches: 1.2, armoires: .5, jeux: 2, arceaux: .9, arrets: .4, plaques: .3, panneaux: .3 };
  for (const [k, l] of Object.entries(P)) if (Array.isArray(l) && Array.isArray(l[0])) P[k] = l.filter((o) => k === 'clotures' ? ![0, .5, 1].some((t) => gene(o[0] + (o[2] - o[0]) * t, o[1] + (o[3] - o[1]) * t)) : !gene(o[0], o[1], LARGE[k] || 0));
  const groupe = new THREE.Group(); groupe.name = 'mobilier'; scene.add(groupe); groupe.matrixAutoUpdate = false;
  const alea = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

  // --- lots d'instances : niveaux[type][n] = géométrie ; remplis selon la caméra
  const lots = [];
  function lot(n, niveaux, bornes, matiere, capacites, ombres) {
    const L = { n, M: new Float32Array(n * 16), C: new Float32Array(n * 3).fill(1), plus: new Float32Array(n), type: new Uint8Array(n), bornes, marge: 3, rempli: [], mailles: niveaux.map((g, k) => g.map((geo) => {
      if (!geo) return null; const m = new THREE.InstancedMesh(geo, matiere[k] || matiere, capacites[k]); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacites[k] * 3).fill(1), 3); geo.setAttribute('aPlus', new THREE.InstancedBufferAttribute(new Float32Array(capacites[k]), 1));
      m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = !!ombres[k]; m.receiveShadow = k < 2; m.userData.ombre = 'proche'; for (const a of [m.instanceMatrix, m.instanceColor, geo.attributes.aPlus]) a.setUsage(THREE.DynamicDrawUsage); groupe.add(m); return m;
    })) };
    lots.push(L); return L;
  }
  const dir = new Vector3(), vu = { x: 1e9, z: 0, a: 9, p: 0 };
  function remplir() {
    camera.getWorldDirection(dir); const cx = camera.position.x, cz = camera.position.z, l = Math.hypot(dir.x, dir.z) || 1, fx = dir.x / l, fz = dir.z / l;
    const demi = Math.atan(Math.tan(camera.fov * RAD / 2) * Math.hypot(1, camera.aspect)) + .14 + Math.abs(Math.asin(Math.max(-1, Math.min(1, dir.y)))) * .7, co = Math.cos(Math.min(3.1, demi));
    for (const L of lots) {
      for (const g of L.mailles) for (const m of g) if (m) m.count = 0;
      const B = L.bornes, max = B[B.length - 1] ** 2;
      for (let i = 0; i < L.n; i++) {
        const x = L.M[i * 16 + 12] - cx, z = L.M[i * 16 + 14] - cz, d2 = x * x + z * z; if (d2 > max) continue;
        const d = Math.sqrt(d2); if (d > 24 && x * fx + z * fz < co * d - L.marge) continue;
        let k = 0; while (d > B[k]) k++; const m = L.mailles[k][L.type[i]]; if (!m || m.count >= m.instanceMatrix.count) continue;
        const j = m.count++; m.instanceMatrix.array.set(L.M.subarray(i * 16, i * 16 + 16), j * 16); m.instanceColor.array.set(L.C.subarray(i * 3, i * 3 + 3), j * 3); m.geometry.attributes.aPlus.array[j] = L.plus[i];
        if (L.ombre && d < B[1] + 30 && L.ombre.count < L.ombre.instanceMatrix.count) L.ombre.instanceMatrix.array.set(L.S.subarray(i * 16, i * 16 + 16), L.ombre.count++ * 16);
      }
      for (const g of L.mailles) for (const m of g) if (m) { m.visible = m.count > 0; if (m.count) for (const a of [m.instanceMatrix, m.instanceColor, m.geometry.attributes.aPlus]) { a.clearUpdateRanges(); a.addUpdateRange(0, m.count * a.itemSize); a.needsUpdate = true; } }
      if (L.ombre) { L.ombre.visible = L.ombre.count > 0; L.ombre.instanceMatrix.needsUpdate = true; }
    }
  }
  const M = new Matrix4(), X = new Vector3(), Y = new Vector3(), Z = new Vector3(), c = new Color();
  // repère posé sur le sol : pente suivie sur la longueur et la largeur
  function assise(x, z, a, dl, dp) { const co = Math.cos(a), si = Math.sin(a), h = (u, v) => H(x + co * u + si * v, z - si * u + co * v), av = h(-dl, 0), ar = h(dl, 0), ga = h(0, -dp), dr = h(0, dp); X.set(co * 2 * dl, Math.max(-.5, Math.min(.5, ar - av)), -si * 2 * dl).normalize(); Z.set(si * 2 * dp, Math.max(-.25, Math.min(.25, dr - ga)), co * 2 * dp).normalize(); Y.crossVectors(Z, X).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z).setPosition(x, (av + ar) / 2, z); return M; }

  // --- voitures
  const geoAuto = J.autos.map((m) => m.niv.map(([ns, ni, o]) => {
    const g = new THREE.BufferGeometry(), pas = (n) => { const d = o; o += n + (-n & 3); return d; }, p = new Int16Array(brut, pas(ns * 6), ns * 3), no = new Int8Array(brut, pas(ns * 3), ns * 3), t = new Uint16Array(brut, pas(ns * 4), ns * 2), ix = new Uint16Array(brut, pas(ni * 2), ni);
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(p, (v) => v / 5000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(t, 2, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g;
  }));
  const nA = P.autos.length, A = lot(nA, [geoAuto.map((g) => g[0]), geoAuto.map((g) => g[1]), geoAuto.map((g, i) => i === 6 ? g[1].clone() : LOIN.includes(i) ? g[2] : null)], [reglages.autoPres, reglages.autoMoyen, reglages.portee], mat.autos, [24, 90, 260], [1, 1, 0]);
  A.S = new Float32Array(nA * 16); const plan = new THREE.PlaneGeometry(1, 1); plan.rotateX(-Math.PI / 2); A.ombre = new THREE.InstancedMesh(plan, mat.contact, 420); A.ombre.frustumCulled = false; A.ombre.matrixAutoUpdate = false; A.ombre.renderOrder = 1; groupe.add(A.ombre);
  const S = new Matrix4();
  P.autos.forEach(([x, z, a, t, k, e], i) => {
    const [L, l, h] = J.autos[t].dims; assise(x, z, a * RAD, 1.3, .7); M.toArray(A.M, i * 16); S.makeScale(L * 1.12, 1, l * 2 * 1.24); S.elements[13] = .025; S.premultiply(M).toArray(A.S, i * 16);
    c.set(PEINTURES[k]).multiplyScalar(.85 + .3 * alea(i)); c.toArray(A.C, i * 3); A.type[i] = t; A.plus[i] = e ? 1 : .3 * alea(i, 1);
    const co = Math.cos(a * RAD), si = Math.sin(a * RAD), y = M.elements[13]; col.polygone([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const p = u * L / 2, r = v * l; return [x + co * p + si * r, z - si * p + co * r]; }), y - .5, y + h);
  });

  A.mailles[2] = LOIN.map((k) => A.mailles[2][k]); // au loin, modèles voisins regroupés

  // --- barrières, potelets, demi-sphères, lampadaires
  const B = lot(P.barrieres.length, [[barriere(J.cases, 1)], [barriere(J.cases, 0)]], [reglages.piecePres, reglages.portee * .7], mat.pieces, [140, 420], [1, 0]);
  P.barrieres.forEach(([x, z, a, s, ab], i) => {
    assise(x, z, a * RAD, .9, .3); const y = M.elements[13]; Y.set(0, 1, 0); if (ab) { const k = (alea(i) - .5) * .55; M.multiply(S.makeRotationX(k)).multiply(S.makeRotationZ((alea(i, 2) - .5) * .12)); }
    M.toArray(B.M, i * 16); c.set(s ? 0x20262f : 0x56635c).multiplyScalar(.8 + .4 * alea(i, 3)).toArray(B.C, i * 3); const co = Math.cos(a * RAD) * .95, si = Math.sin(a * RAD) * .95; col.mur(x - co, z + si, x + co, z - si, y - .5, y + 1.05);
  });
  const Po = lot(P.potelets.length, [[potelet(J.cases, 1)], [potelet(J.cases, 0)]], [reglages.piecePres, reglages.portee * .6], mat.pieces, [110, 200], [1, 0]);
  P.potelets.forEach(([x, z, b], i) => { const y = H(x, z), k = alea(i) < .1 ? .16 : .02; M.makeRotationZ((alea(i, 1) - .5) * k).multiply(S.makeRotationX((alea(i, 2) - .5) * k)).setPosition(x, y, z).toArray(Po.M, i * 16); c.set(b ? 0xd6d4cc : 0x3a3f45).toArray(Po.C, i * 3); col.cercle(x, z, .08, y - .5, y + 1.15); });
  const Sp = lot(P.spheres.length, [[sphere(J.cases)]], [70], mat.pieces, [Math.max(1, P.spheres.length)], [1]);
  P.spheres.forEach(([x, z], i) => { const y = H(x, z); M.makeRotationY(alea(i) * 6).setPosition(x, y, z).toArray(Sp.M, i * 16); c.setScalar(.75 + .3 * alea(i, 1)).toArray(Sp.C, i * 3); col.cercle(x, z, .27, y - .5, y + .32); });
  const La = lot(P.lampes.length, [[0, 1, 2].map((t) => lampe(J.cases, t, 1)), [0, 1, 2].map((t) => lampe(J.cases, t, 0))], [reglages.piecePres * 1.3, reglages.portee * 1.25], mat.pieces, [40, 220], [1, 0]); La.marge = 6;
  P.lampes.forEach(([x, z, a, t, e], i) => {
    const y = H(x, z), r = a * RAD, [d, h] = HAUT[t]; M.makeRotationY(r).multiply(S.makeRotationZ((alea(i) - .5) * .035)).setPosition(x, y, z).toArray(La.M, i * 16); La.type[i] = t; La.plus[i] = e === 0 ? 0 : e === 1 ? 1 : 2 + alea(i, 1); col.cercle(x, z, .13, y - .5, y + 4);
    if (e) ctx.ajouterLumiere({ x: x + Math.cos(r) * d, y: y + h - .12, z: z - Math.sin(r) * d, couleur: 0xff9a3d, portee: t ? 16 : 11, intensite: (t ? .8 : .55) * (.8 + .4 * alea(i, 2)) * reglages.lampes, vacille: e === 2 ? .8 : .12 });
  });

  // --- pièces fixes fusionnées par secteur de 160 m
  const secteurs = new Map(), modeles = new Map(), sect = (x, z) => { const k = Math.floor(x / 160) + ',' + Math.floor(z / 160); if (!secteurs.has(k)) secteurs.set(k, { f: new Forme(J.cases), v: new Forme(J.cases) }); return secteurs.get(k); };
  const RAYON = { gros: .14, cones: .36, panneaux: .05, plaques: .05, arrets: .06, corbeilles: .22, feux: .08, postes: .24 }, BOITE = { bacs: [.62, .45, 1.2], tri: [.75, .65, 1.8], armoires: [.5, .22, 1.4], bancs: [.9, .25, .5], affiches: [.75, .12, 2.5], arceaux: [.36, .82, .8] };
  const poser = (type, x, z, a, p) => {
    const cle = type + p.join('_'); let m = modeles.get(cle); if (!m) { m = { f: new Forme(J.cases), v: new Forme(J.cases) }; FIXES[type](m.f, m.v, p); modeles.set(cle, m); }
    const y = H(x, z), s = sect(x, z), r = a * RAD, co = Math.cos(r), si = Math.sin(r), pt = (u, v) => [x + co * u + si * v, z - si * u + co * v]; M.makeRotationY(r).setPosition(x, y, z); s.f.ajoute(m.f, M); if (m.v.i.length) s.v.ajoute(m.v, M);
    if (RAYON[type]) col.cercle(x, z, RAYON[type], y - .5, y + 2);
    if (BOITE[type]) { const [l, w, h] = BOITE[type]; col.polygone([pt(-l, -w), pt(l, -w), pt(l, w), pt(-l, w)], y - .5, y + h); }
    if (type === 'abribus') { col.mur(...pt(-2.05, -.72), ...pt(2.05, -.72), y - .5, y + 2.5); for (const u of [-2.05, 2.05]) col.mur(...pt(u, -.8), ...pt(u, .42), y - .5, y + 2.5); const [lx, lz] = pt(.6, -.05); ctx.ajouterLumiere({ x: lx, y: y + 2.2, z: lz, couleur: 0xd6e2ff, portee: 6.5, intensite: .55, vacille: alea(x) < .4 ? .9 : .1, halo: .25 }); }
    if (type === 'jeux') { const k = p[0]; if (k === 0) col.polygone([pt(-.7, -.65), pt(.7, -.65), pt(.7, .65), pt(-.7, .65)], y - .5, y + 3); else if (k === 2) col.cercle(x, z, 1.45, y - .5, y + 1.6); else for (const u of k === 1 ? [-1.6, 1.6] : [0]) col.cercle(...pt(u, 0), .3, y - .5, y + 2); }
  };
  for (const [x, z] of P.gros) poser('gros', x, z, 0, []); for (const [x, z] of P.cones) poser('cones', x, z, 0, []);
  for (const [x, z, a, k] of P.panneaux) poser('panneaux', x, z, a, [k]); for (const [x, z, a, n, b, m] of P.plaques) poser('plaques', x, z, a, [a, n, b, m]);
  for (const t of ['arrets', 'abribus', 'tri', 'jeux']) for (const [x, z, a, k] of P[t]) poser(t, x, z, a, [k]); for (const [x, z, a, t, g] of P.bacs) poser('bacs', x, z, a, [t, g]);
  for (const t of ['postes', 'armoires', 'bancs', 'arceaux', 'feux']) for (const [x, z, a] of P[t]) poser(t, x, z, a, []); P.corbeilles.forEach(([x, z, k], i) => poser('corbeilles', x, z, alea(i) * 360, [k])); P.affiches.forEach(([x, z, a, k], i) => poser('affiches', x, z, a, [k, i % 4]));
  const carre = new THREE.PlaneGeometry(1, 1), I = new Matrix4(), u01 = [0, 1, 1, 1, 0, 0, 1, 0]; let cumul = 0;
  for (const [x0, z0, x1, z1, t] of P.clotures) {
    const [h, teinte, rep] = CLOTURE[t], y0 = H(x0, z0), y1 = H(x1, z1), s = sect(x0, z0), L = Math.hypot(x1 - x0, z1 - z0), n = [(z1 - z0) / L, 0, (x0 - x1) / L], g = carre.clone(), u0 = cumul, u1 = cumul + rep * L / 2.5, v0 = 1 - t / 3 - .004, v1 = 1 - (t + 1) / 3 + .004; cumul = u1 % 1;
    g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0 + h, z0, x1, y1 + h, z1, x0, y0 + .04, z0, x1, y1 + .04, z1], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([...n, ...n, ...n, ...n], 3)); s.v.pose(g, I, teinte, { r: .5, m: .3, sale: 0, uvs: u01.map((v, i) => i & 1 ? (v ? v0 : v1) : (v ? u1 : u0)) });
    s.f.tube(new Vector3(x0, y0 - .1, z0), new Vector3(x0, y0 + h + .05, z0), t === 2 ? .045 : .032, t === 2 ? .045 : .032, 4, teinte, { r: .45, m: .4, sale: 0 }); col.mur(x0, z0, x1, z1, Math.min(y0, y1) - .5, Math.max(y0, y1) + h);
  }
  const fixes = [];
  for (const { f, v } of secteurs.values()) for (const [k, m] of [[f, mat.pieces], [v, mat.claires]]) if (k.i.length) { const o = new THREE.Mesh(k.geo(), m); o.matrixAutoUpdate = false; o.receiveShadow = true; o.castShadow = m === mat.pieces; o.userData.ombre = 'proche'; if (m === mat.claires) o.renderOrder = 2; groupe.add(o); fixes.push(o); }
  remplir();

  function suivre() { // appelé aussi juste avant le rendu : le joueur bouge la caméra après ce module
    camera.getWorldDirection(dir); const a = Math.atan2(dir.x, dir.z), p = camera.position; let da = Math.abs(a - vu.a); if (da > Math.PI) da = 2 * Math.PI - da;
    if (da < .09 && Math.abs(dir.y - vu.p) < .15 && Math.hypot(p.x - vu.x, p.z - vu.z) < 1.2) return; vu.a = a; vu.p = dir.y; vu.x = p.x; vu.z = p.z; remplir();
    for (const o of fixes) { const s = o.geometry.boundingSphere; o.visible = Math.hypot(s.center.x - p.x, s.center.z - p.z) < reglages.portee * .8 + s.radius; }
  }
  const avant = scene.onBeforeRender; scene.onBeforeRender = function (...r) { suivre(); avant.apply(this, r); };
  return { reglages, maj: suivre };
}
