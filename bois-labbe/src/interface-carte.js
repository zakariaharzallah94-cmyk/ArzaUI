// Petite carte ronde (tournée dans le sens du regard) et nom de la rue ou du lieu, depuis batiments.json / routes.json.
const NOMS = {
  "ALLEE(S) DE LA GOELETTE": 'Allée de la Goélette', "CHE DU BOIS L'ABBE": "Chemin du Bois-l’Abbé", "chemin du bois l'abbé": "Chemin du Bois-l’Abbé", 'PAS JEAN MOULIN': 'Passage Jean Moulin', 'RES VILLEBOIS MAREUIL': 'Résidence Villebois-Mareuil',
  'RESIDENCE LA FONTAINE': 'Résidence La Fontaine', 'RTE DU PLESSIS': 'Route du Plessis-Trévise', 'Route du Plessis-Trevise': 'Route du Plessis-Trévise', 'Rue du Plessis Trevise': 'Rue du Plessis-Trévise', "Res du Bois l'Abbé": 'Résidence du Bois-l’Abbé',
  'Avenue Salvador Allendé': 'Avenue Salvador Allende', 'Rue Villebois - Mareuil': 'Rue Villebois-Mareuil', "Rue de l'Etang": 'Rue de l’Étang', 'Rue des Chrysanthemes': 'Rue des Chrysanthèmes', 'Villa Ile de France': 'Villa Île-de-France', 'Villa de Franche Comte': 'Villa de Franche-Comté',
  'Rue Fusilles de Chateaubriant': 'Rue des Fusillés de Châteaubriant', 'Rue Jean de la Fontaine': 'Rue Jean de La Fontaine', 'Place de la Goelette': 'Place de la Goélette', 'Avenue Emile Renaud': 'Avenue Émile Renaud', 'Avenue Andre Gaubert': 'Avenue André Gaubert',
  'Allee de la Galiote': 'Allée de la Galiote', 'Allee des Bordes': 'Allée des Bordes', 'avenue de coeuilly': 'Avenue de Cœuilly', 'avenue de chennevières': 'Avenue de Chennevières', 'avenue joseph cugnot': 'Avenue Joseph Cugnot', "Rue du Bois l'Abbé": 'Rue du Bois-l’Abbé',
};
export const beauNom = (n) => { n = n.replace(/\s+/g, ' ').trim(); if (NOMS[n]) return NOMS[n]; if (n === n.toLowerCase()) n = n.split(' ').map((m, i) => (i && /^(de|du|des|la|le|les|et)$/.test(m) ? m : m[0].toUpperCase() + m.slice(1))).join(' '); return n.replace(/'/g, '’'); };
const dans = (P, x, z) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d; };

export function ruesEtLieux(monde, lieux) {
  const C = 24, G = new Map(), cle = (a, b) => a * 10007 + b;
  for (const r of monde.routes) { if (!r.nom?.trim()) continue; const nom = beauNom(r.nom);
    for (let i = 1; i < r.l.length; i++) { const [x1, z1] = r.l[i - 1], [x2, z2] = r.l[i], s = { nom, w: r.w || 4, x1, z1, x2, z2 };
      for (let a = Math.floor((Math.min(x1, x2) - 14) / C); a <= Math.floor((Math.max(x1, x2) + 14) / C); a++) for (let b = Math.floor((Math.min(z1, z2) - 14) / C); b <= Math.floor((Math.max(z1, z2) + 14) / C); b++) { const k = cle(a, b); (G.get(k) || G.set(k, []).get(k)).push(s); } } }
  lieux.sort((a, b) => a.rang - b.rang);
  return {
    rue(x, z) { let m = 1e9, n = null; for (const s of G.get(cle(Math.floor(x / C), Math.floor(z / C))) || []) { const dx = s.x2 - s.x1, dz = s.z2 - s.z1, k = Math.min(1, Math.max(0, ((x - s.x1) * dx + (z - s.z1) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - s.x1 - dx * k, z - s.z1 - dz * k) - s.w / 2; if (d < 5.5 && d < m) { m = d; n = s.nom; } } return n; },
    lieu(x, z) { return lieux.find((l) => dans(l.p, x, z))?.nom || null; },
  };
}

export function petiteCarte(canvas, monde) {
  const c2 = canvas.getContext('2d'), C = 90, cases = new Map(), cle = (a, b) => a * 10007 + b, cas = (x, z) => { const k = cle(Math.floor(x / C), Math.floor(z / C)); return cases.get(k) || cases.set(k, { bat: new Path2D(), tour: new Path2D(), rues: {} }).get(k); };
  for (const b of monde.batiments) { let x = 0, z = 0; for (const p of b.r) { x += p[0]; z += p[1]; } const k = cas(x / b.r.length, z / b.r.length), P = b.h > 24 ? k.tour : k.bat; b.r.forEach((p, i) => (i ? P.lineTo(p[0], p[1]) : P.moveTo(p[0], p[1]))); P.closePath(); }
  for (const r of monde.routes) { const pied = /Sentier|Escalier/.test(r.nature), w = pied ? 2 : Math.max(4, Math.min(9, r.w || 5)); for (let i = 1; i < r.l.length; i++) { const [x1, z1] = r.l[i - 1], [x2, z2] = r.l[i], k = cas((x1 + x2) / 2, (z1 + z2) / 2), P = k.rues[w] ||= new Path2D(); P.moveTo(x1, z1); P.lineTo(x2, z2); } }
  let cote = 0;
  return {
    dessine(x, z, lacet, but, pliee, t) {
      const css = canvas.clientWidth || 148, dpr = Math.min(3, devicePixelRatio || 1), n = Math.round(css * dpr); if (n !== cote) { cote = n; canvas.width = canvas.height = n; }
      const R = n / 2, portee = pliee ? 60 : 105, e = R / portee; c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, n, n);
      c2.save(); c2.beginPath(); c2.arc(R, R, R * .97, 0, 7); c2.clip(); c2.fillStyle = 'rgba(9,12,28,.66)'; c2.fillRect(0, 0, n, n);
      if (!pliee) {
        c2.translate(R, R); c2.rotate(lacet); c2.scale(e, e); c2.translate(-x, -z); c2.lineCap = 'round';
        const a0 = Math.floor((x - portee) / C), a1 = Math.floor((x + portee) / C), b0 = Math.floor((z - portee) / C), b1 = Math.floor((z + portee) / C), K = [];
        for (let a = a0 - 1; a <= a1 + 1; a++) for (let b = b0 - 1; b <= b1 + 1; b++) { const k = cases.get(cle(a, b)); if (k) K.push(k); }
        for (const k of K) for (const w in k.rues) { c2.lineWidth = +w; c2.strokeStyle = +w === 2 ? 'rgba(150,146,170,.22)' : 'rgba(128,132,170,.42)'; c2.stroke(k.rues[w]); }
        c2.fillStyle = 'rgba(233,220,195,.62)'; for (const k of K) c2.fill(k.bat); c2.fillStyle = 'rgba(244,232,208,.95)'; for (const k of K) c2.fill(k.tour);
      }
      c2.restore();
      // nord, puis le but
      const nx = R + Math.sin(lacet) * R * .8, ny = R - Math.cos(lacet) * R * .8; c2.font = `${Math.round((pliee ? 13 : 14) * dpr)}px "Zen Antique",serif`; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.lineWidth = 3 * dpr; c2.strokeStyle = 'rgba(6,7,15,.85)'; c2.fillStyle = '#ff7a5c'; c2.strokeText('N', nx, ny); c2.fillText('N', nx, ny);
      if (but) { const dx = but.x - x, dz = but.z - z, s = Math.sin(lacet), c = Math.cos(lacet); let px = (dx * c - dz * s) * e, py = (dx * s + dz * c) * e; const l = Math.hypot(px, py), m = R * .84; if (l > m) { px *= m / l; py *= m / l; } c2.save(); c2.translate(R + px, R + py); c2.rotate(Math.PI / 4); c2.fillStyle = `rgba(255,120,50,${.22 + .12 * Math.sin(t * 2.6)})`; const g = 6.5 * dpr; c2.fillRect(-g, -g, 2 * g, 2 * g); c2.fillStyle = '#ff9a3d'; const q = 3 * dpr; c2.fillRect(-q, -q, 2 * q, 2 * q); c2.restore(); }
      const f = (pliee ? 7 : 6) * dpr; c2.beginPath(); c2.moveTo(R, R - f * 1.25); c2.lineTo(R + f * .8, R + f); c2.lineTo(R, R + f * .5); c2.lineTo(R - f * .8, R + f); c2.closePath(); c2.fillStyle = '#d8352a'; c2.strokeStyle = '#fff3dc'; c2.lineWidth = 1.2 * dpr; c2.fill(); c2.stroke();
    },
  };
}
