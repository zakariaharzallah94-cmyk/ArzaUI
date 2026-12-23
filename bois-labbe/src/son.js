// Son : vent et feuilles, bourdon grave, corbeaux, feu des braseros, cloche ou tambour très loin, pas selon le sol, voix de MUWWEIZ.
import * as THREE from 'three';
const borne = (x, a, b) => Math.min(b, Math.max(a, x)), alea = (a, b) => a + Math.random() * (b - a), auSort = (l) => l[Math.floor(Math.random() * l.length)];
// matière du sol -> famille de pas ; zones de monde.js : 0 herbe, 1 route, 2 trottoir, 3 parking, 4 allée, 5 sous-bois, 6 sport, 7 bâtiment
const ZONE_PAS = ['herbe', 'dur', 'dur', 'dur', 'gravier', 'feuilles', 'dur', 'dur'];
export const famille = (m) => { if (typeof m === 'number') return ZONE_PAS[m] || 'dur'; const s = String(m).toLowerCase(); return /feuil|bois|terre|humus|mousse/.test(s) ? 'feuilles' : /herbe|pelouse|gazon/.test(s) ? 'herbe' : /gravi|sable|allee|allée|stabil/.test(s) ? 'gravier' : 'dur'; };

export async function creer(ctx) {
  const S = { muet: false, pret: false, compte: {} }, P = new THREE.Vector3(), D = new THREE.Vector3(), H = new THREE.Vector3();
  try { S.muet = localStorage.getItem('bl.son') === '0'; } catch {}
  let A = null, maitre, ambiance, reverb, tampons = {}, index = null, noeuds = {}, rafale = .5, rafaleVise = .5, tRafale = 0, tCorbeau = 9, tLoin = 48, tChouette = 70, feuIdx = -1, tFeu = 0;
  const octets = {}, veut = ['vent', 'siffle', 'feu', 'court'];
  // téléchargé pendant le chargement, décodé au premier geste
  const attente = Promise.all([ctx.charge.json('son/son-index.json').then((j) => { index = j; }), ...veut.map((n) => ctx.charge.audioOctets(`son/son-${n}.mp3`).then((b) => { octets[n] = b; }))]).catch((e) => console.warn('son', e.message));

  const gain = (v = 0, vers = null) => { const g = A.createGain(); g.gain.value = v; if (vers) g.connect(vers); return g; };
  const filtre = (type, f, q = .7) => { const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const vers = (param, v, s = .3) => param.setTargetAtTime(v, A.currentTime, s);
  const boucle = (buf, vit = 1) => { const s = A.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = .06; s.loopEnd = buf.duration - .06; s.playbackRate.value = vit; s.start(0, Math.random() * buf.duration * .8); return s; };
  const place = (x, y, z, ref = 4, attenue = 1.1, hrtf = false) => { const p = A.createPanner(); p.panningModel = hrtf ? 'HRTF' : 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = attenue; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); return p; };
  const joue = (nom, { v = 1, vit = 1, sortie, delai = 0, coupe = 0 } = {}) => {
    const m = index?.[nom], b = tampons.court; if (!m || !b) return null; const [d, l] = auSort(m), s = A.createBufferSource(), g = gain(v, sortie || maitre); s.buffer = b; s.playbackRate.value = vit; S.compte[nom] = (S.compte[nom] || 0) + 1;
    if (coupe) { const f = filtre('lowpass', coupe); s.connect(f).connect(g); } else s.connect(g); s.start(A.currentTime + delai, d + .025, l); return s; // 25 ms : retard ajouté par le mp3
  };

  async function demarrer() {
    if (A) { if (A.state !== 'running' && !document.hidden) A.resume?.().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; A = new AC({ latencyHint: 'interactive' }); S.contexte = A; A.resume?.().catch(() => {});
    maitre = gain(0); const comp = A.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3.5; comp.attack.value = .006; comp.release.value = .22; maitre.connect(comp).connect(A.destination); S.maitre = maitre;
    ambiance = gain(1, maitre);
    // écho long entre les barres
    const n = Math.floor(A.sampleRate * 2.8), ir = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const u = i / n, k = .55 - .42 * u; y += ((Math.random() * 2 - 1) - y) * k; d[i] = y * Math.pow(1 - u, 2.6) * (i < A.sampleRate * .02 ? i / A.sampleRate / .02 : 1); } for (const [t, a] of [[.17, .5], [.31, .32], [.52, .2]]) { const j = Math.floor(A.sampleRate * (t + c * .013)); for (let i = 0; i < 400; i++) d[j + i] += (Math.random() * 2 - 1) * a * (1 - i / 400); } }
    reverb = A.createConvolver(); reverb.buffer = ir; reverb.connect(gain(.55, maitre));
    await attente; await Promise.all(veut.map(async (k) => { if (octets[k]) try { tampons[k] = await A.decodeAudioData(octets[k].slice(0)); } catch (e) { console.warn('son illisible', k); } }));
    if (tampons.vent) { // vent dans les arbres (grave à médium) et feuilles (aigu), même enregistrement à deux vitesses
      noeuds.vent = gain(0, ambiance); boucle(tampons.vent, .86).connect(filtre('lowpass', 1500)).connect(noeuds.vent);
      noeuds.feuilles = gain(0, ambiance); boucle(tampons.vent, 1.22).connect(filtre('highpass', 1900)).connect(noeuds.feuilles);
    }
    if (tampons.siffle) { noeuds.siffle = gain(0, ambiance); boucle(tampons.siffle, .8).connect(noeuds.siffle); }
    // bourdon : quintes graves à peine désaccordées, avec un peu d'harmoniques pour les petits haut-parleurs
    noeuds.bourdon = gain(0, ambiance); const lp = filtre('lowpass', 210, .5); lp.connect(noeuds.bourdon); for (const [f, v, t] of [[41.2, .5, 'triangle'], [41.45, .5, 'triangle'], [61.9, .26, 'sawtooth'], [82.6, .16, 'sawtooth'], [82.2, .16, 'sawtooth']]) { const o = A.createOscillator(); o.type = t; o.frequency.value = f; o.connect(gain(v, lp)); o.start(); }
    if (tampons.feu) { noeuds.feu = gain(0); noeuds.feuP = place(0, 0, 0, 2.4, 1.5); boucle(tampons.feu).connect(noeuds.feu).connect(noeuds.feuP).connect(ambiance); }
    S.pret = true; regler(2.2);
  }
  const niveau = () => (S.muet ? 0 : ctx.mods.joueur?.etat === 'pause' ? .3 : .95), regler = (s = .25) => { if (A && maitre) vers(maitre.gain, niveau(), s); };
  S.couper = (v) => { S.muet = v; try { localStorage.setItem('bl.son', v ? '0' : '1'); } catch {} regler(.12); };
  for (const n of ['pointerdown', 'touchend', 'keydown', 'click']) addEventListener(n, demarrer, { capture: true, passive: true }); ctx.ecouter('geste', demarrer);
  document.addEventListener('visibilitychange', () => { if (A) document.hidden ? A.suspend() : A.resume?.().catch(() => {}); });
  ctx.ecouter('etat', () => regler(.35));

  // pas : jamais deux fois le même ton, un peu à gauche puis à droite
  ctx.ecouter('pas', ({ matiere, force = .8, gauche, saut }) => {
    if (!S.pret) return; const f = famille(matiere), p = A.createStereoPanner?.(), s = gain(1); if (p) { p.pan.value = saut ? 0 : gauche ? -.13 : .13; s.connect(p).connect(maitre); } else s.connect(maitre); s.connect(gain(.10, reverb));
    const v = ({ dur: .62, herbe: .42, gravier: .50, feuilles: .52 })[f] * force * alea(.82, 1.08); joue(f, { v, vit: alea(.90, 1.08) * (force > 1 ? 1.06 : .98), sortie: s, coupe: f === 'dur' ? 5200 : 0 }); if (saut) joue(f, { v: v * .8, vit: .8, sortie: s, delai: .035 }); S.dernierPas = f;
  });

  // voix de MUWWEIZ, posée sur lui
  const voix = new Map(), chargeVoix = (p) => { if (!voix.has(p)) voix.set(p, ctx.charge.audioOctets(p.replace(/^\/?assets\//, '')).then((b) => b)); return voix.get(p); };
  ctx.ecouter('parle', async ({ son, duree }) => {
    if (!A || !son) return; try {
      let b = son; if (typeof son === 'string') { b = voix.get('#' + son); if (!b) { b = await A.decodeAudioData((await chargeVoix(son)).slice(0)); voix.set('#' + son, b); } } else if (son instanceof ArrayBuffer) b = await A.decodeAudioData(son.slice(0)); else if (typeof son === 'object' && !(son instanceof AudioBuffer)) return;
      const p = ctx.mods.pnj.position, s = A.createBufferSource(), n = place(p.x, p.y + 1.6, p.z, 3.2, .8, true), g = gain(1.25); s.buffer = b; s.connect(g); g.connect(n).connect(maitre); g.connect(gain(.16, reverb)); s.start(); S.voix = (S.voix || 0) + 1;
      vers(ambiance.gain, .5, .15); setTimeout(() => vers(ambiance.gain, 1, .8), (b.duration || duree || 2) * 1000 + 300);
    } catch (e) { console.warn('voix', e.message); }
  });
  ctx.ecouter('pret', () => { const v = ctx.mods.pnj?.son ?? ctx.mods.pnj?.voix; if (typeof v === 'string') chargeVoix(v).catch(() => {}); });

  const loin = (nom, x, y, z, o) => { const n = place(x, y, z, 14, 1), g = gain(1); g.connect(n).connect(ambiance); g.connect(gain(o.echo, reverb)); return joue(nom, { ...o, sortie: g }); };
  S.maj = (dt, t) => {
    if (!S.pret || A.state !== 'running') return; const c = ctx.camera, L = A.listener; c.getWorldPosition(P); c.getWorldDirection(D); H.set(0, 1, 0).applyQuaternion(c.quaternion);
    if (L.positionX) { const T = A.currentTime + .03; L.positionX.linearRampToValueAtTime(P.x, T); L.positionY.linearRampToValueAtTime(P.y, T); L.positionZ.linearRampToValueAtTime(P.z, T); L.forwardX.value = D.x; L.forwardY.value = D.y; L.forwardZ.value = D.z; L.upX.value = H.x; L.upY.value = H.y; L.upZ.value = H.z; } else { L.setPosition(P.x, P.y, P.z); L.setOrientation(D.x, D.y, D.z, H.x, H.y, H.z); }
    // rafales
    if ((tRafale -= dt) < 0) { tRafale = alea(3, 9); rafaleVise = Math.random() ** 1.4; } rafale += (rafaleVise - rafale) * (1 - Math.exp(-dt * .55)); S.rafale = rafale;
    if ((tFeu -= dt) < 0) {
      tFeu = .4; const z = ctx.monde.zone(P.x, P.z), arbres = z === 5 ? 1 : z === 0 ? .7 : .38;
      if (noeuds.vent) { vers(noeuds.vent.gain, .55 + .95 * rafale, .8); vers(noeuds.feuilles.gain, (.16 + .85 * rafale) * arbres, .8); }
      if (noeuds.siffle) vers(noeuds.siffle.gain, Math.max(0, rafale - .45) * .55, 1.2); vers(noeuds.bourdon.gain, .115 + .05 * Math.sin(t * .13), 1.5);
      // le feu le plus proche
      if (noeuds.feu) { let m = 26, k = -1; ctx.lumieres.forEach((l, i) => { if ((l.vacille || 0) < .45) return; const d = Math.hypot(l.x - P.x, l.z - P.z, (l.y - P.y) * .6); if (d < m) { m = d; k = i; } });
        if (k !== feuIdx) { vers(noeuds.feu.gain, 0, .12); feuIdx = k; const l = ctx.lumieres[k]; if (l) { const q = noeuds.feuP; if (q.positionX) { const T = A.currentTime + .4; q.positionX.setValueAtTime(l.x, T); q.positionY.setValueAtTime(l.y, T); q.positionZ.setValueAtTime(l.z, T); } else q.setPosition(l.x, l.y, l.z); } }
        else if (k >= 0) vers(noeuds.feu.gain, 2.1 * borne((26 - m) / 8, 0, 1), .25); S.feu = k; }
    }
    if (ctx.mods.joueur?.etat === 'pause') return;
    if ((tCorbeau -= dt) < 0) { tCorbeau = alea(16, 52); const a = alea(0, 6.28), d = alea(28, 75), n = Math.random() < .4 ? 2 : 1; for (let i = 0; i < n; i++) loin('corbeau', P.x + Math.cos(a + i * .4) * d, P.y + alea(10, 30), P.z + Math.sin(a + i * .4) * d, { v: alea(.9, 1.5), vit: alea(.84, 1.02), echo: .22, coupe: 4600, delai: i * alea(.7, 1.6) }); }
    if ((tChouette -= dt) < 0) { tChouette = alea(80, 190); const a = alea(0, 6.28); loin('chouette', P.x + Math.cos(a) * 80, P.y + 14, P.z + Math.sin(a) * 80, { v: 1.3, vit: alea(.9, 1), echo: .3 }); }
    if ((tLoin -= dt) < 0) { tLoin = alea(95, 210); if (Math.random() < .5) loin('cloche', 68, P.y + 18, 169, { v: 1.6, vit: .62, echo: .55, coupe: 2400 }); else for (let i = 0; i < 3; i++) loin('tambour', -96, P.y + 6, -113, { v: 2.3 - i * .35, vit: .58, echo: .6, coupe: 900, delai: i === 2 ? 2.1 : i * 1.35 }); }
  };
  return S;
}
