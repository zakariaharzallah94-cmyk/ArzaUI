/* Onze Cents : ce que fait la page. Le moteur est dans verre.js. */
(() => {
  const $ = s => document.querySelector(s), html = document.documentElement, { borne, mix, dou, U, N, FORMES } = Verre, Q = new URLSearchParams(location.search);
  const nb = (x, d = 0) => x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/\u202f/g, '\u00a0'), lent = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const LIEU = document.querySelector('#lieu').textContent;
  const cont = cl => cl < 95 ? nb(cl) + ' cl' : nb(cl / 100, 1) + ' l';
  const OXYDES = [
    { id: 'clair', nom: 'sans couleur', de: 'transparent', t: [.30, .10, .17], c: '#dbe6e2', a: '#13201c' },
    { id: 'cobalt', nom: 'bleu de cobalt', de: 'bleu de cobalt', t: [11, 5.4, .45], c: '#1f56c9', a: '#1f56c9' },
    { id: 'cuivre', nom: 'turquoise de cuivre', de: 'turquoise', t: [12, 1.5, 1.2], c: '#1d9aa6', a: '#0c7781' },
    { id: 'manganese', nom: 'violet de manganèse', de: 'violet', t: [2.4, 8.5, 1.9], c: '#8a4bb0', a: '#7a3aa2' },
    { id: 'fer', nom: 'vert de fer', de: 'vert', t: [7, .9, 5.2], c: '#4c8f4a', a: '#2f7434' },
    { id: 'selenium', nom: 'rouge de sélénium', de: 'rouge', t: [.35, 8.5, 9.5], c: '#d8402f', a: '#c02f20' }];
  const PIECES = [
    { img: 'vase', nom: 'Vase à hanches', forme: 'vase', ox: 1, air: 235, prix: '165 €' }, { img: 'carafe', nom: 'Carafe de table', forme: 'carafe', ox: 0, air: 118, prix: '96 €' },
    { img: 'gobelet', nom: 'Gobelet à fond épais', forme: 'gobelet', ox: 4, air: 30, prix: '38 €' }, { img: 'coupe', nom: 'Grande coupe', forme: 'coupe', ox: 5, air: 150, prix: '140 €' },
    { img: 'globe', nom: 'Vase boule torsadé', forme: 'globe', ox: 2, air: 180, vrille: 1, prix: '128 €' }, { img: 'petit', nom: 'Vase d’une seule fleur', forme: 'vase', ox: 3, air: 42, prix: '54 €' }];
  const calcule = p => Verre.profil({ air: p.air, masse: 560, m: 1, forme: p.forme, touches: p.touches || new Float32Array(N + 1), tire: .35, fond: 0 });

  /* ---------- les pièces en vente ---------- */
  $('#table').innerHTML = PIECES.map((p, i) => { const q = calcule(p); return `<li class="piece" style="--c:${p.ox ? OXYDES[p.ox].c : '#8fa39a'}"><figure><img src="img/${p.img}.webp" alt="${p.nom}, ${OXYDES[p.ox].nom}" loading="lazy" width="1000" height="1000"></figure><h3>${p.nom}</h3><dl><div><dt>Hauteur</dt><dd>${nb(q.haut)} cm</dd></div><div><dt>Contenance</dt><dd>${cont(q.cl)}</dd></div><div><dt>Prix</dt><dd>${p.prix}</dd></div></dl><button class="refaire" data-i="${i}">Souffler la même</button></li>`; }).join('');

  /* ---------- la pièce du visiteur ---------- */
  const P = { air: 3, T: 1130, m: 0, vm: 0, forme: 'vase', ox: 1, touches: new Float32Array(N + 1), vrille: 0, vr: 0, souffle: 0, appuie: false, etape: 'chaud', k: 0, az: -.62, tour: 0, onde: 1, haut: 1 };
  let V = null; try { V = Verre.creer($('#verre'), { petit: Math.min(innerWidth, innerHeight) < 700, garde: Q.has('test') }); } catch (e) { console.warn(e); }
  if (!V) { html.classList.add('sans'); $('h1').textContent = 'Soufflé à la canne.'; $('#lieu').textContent = 'Onze Cents, verrerie à Autun. Votre appareil ne sait pas calculer le verre en direct : les pièces sont juste en dessous.'; }
  const dit = t => { const d = $('#dit'); if (d.textContent !== t) d.textContent = t; };
  const trait = p => { const O = p.O, k = 34 / Math.max(p.h, p.rx * 2), f = q => `${(22 + q[0] * k).toFixed(1)} ${(36 - q[1] * k).toFixed(1)}`, g = q => `${(22 - q[0] * k).toFixed(1)} ${(36 - q[1] * k).toFixed(1)}`, B = O.slice(9, O.length - 7).filter((_, i) => i % 3 === 0 || i > N - 3); return `M${B.map(g).reverse().join('L')}L${B.map(f).join('L')}`; };
  $('#formes').innerHTML = Object.entries(FORMES).map(([k, f]) => `<button class="forme" data-f="${k}" aria-pressed="false" aria-label="${f.nom}"><svg viewBox="0 0 44 38" aria-hidden="true"><path d="${trait(calcule({ air: { gobelet: 30, coupe: 120, globe: 180, carafe: 118, vase: 235 }[k], forme: k }))}"/></svg></button>`).join('') + '<button class="forme" id="vrille" aria-pressed="false" aria-label="Côtes torsadées"><svg viewBox="0 0 44 38" aria-hidden="true"><path d="M12 3c-5 11 7 21 2 32M22 3c-5 11 7 21 2 32M32 3c-5 11 7 21 2 32"/></svg></button>';
  $('#oxydes').innerHTML = OXYDES.map((o, i) => `<button class="oxyde" data-o="${i}" style="--c:${o.c}" aria-pressed="${i === P.ox}" aria-label="${o.nom}"><i></i></button>`).join('');

  const piece = () => { if (!V) return calcule(P); if (V.E.air !== P.air || V.E.forme !== P.forme || V.E.m !== P.m) { Object.assign(V.E, { air: P.air, forme: P.forme, m: P.m }); V.change(); } return V.piece; };
  function mesures() { const q = piece(); $('#cl').textContent = cont(q.cl); $('#mm').textContent = nb(q.mm, 1) + ' mm'; $('#souffle').style.setProperty('--v', borne(P.air / plafond())); }
  const MAXI = { gobelet: 45, coupe: 170, globe: 260, carafe: 165, vase: 300 }; let plaf = 260; function plafond() { return plaf; }
  function cherche() { let a = 10, b = 420; for (let i = 0; i < 12; i++) { const c = (a + b) / 2; if (calcule({ air: c, forme: P.forme, touches: P.touches }).mm > 1.75) a = c; else b = c; } plaf = P.cible && P.forme ? Math.min(a, MAXI[P.forme] || a) : a; }
  cherche();

  /* ---------- souffler ---------- */
  const son = Sons();
  function appuyer(o) { if (o === P.appuie || P.etape !== 'chaud') return; P.appuie = o; son.souffle(o); if (o) reveille(); }
  const bs = $('#souffle');
  bs.addEventListener('pointerdown', e => { e.preventDefault(); bs.focus({ preventScroll: true, focusVisible: false }); try { bs.setPointerCapture(e.pointerId); } catch (_) {} appuyer(true); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) bs.addEventListener(t, () => appuyer(false));
  bs.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); appuyer(true); } }); bs.addEventListener('keyup', () => appuyer(false)); bs.addEventListener('contextmenu', e => e.preventDefault());
  bs.addEventListener('click', e => { if (e.detail === 0 && !P.appuie) { appuyer(true); setTimeout(() => appuyer(false), 700); } });   // lecteur d'écran

  /* ---------- toucher le verre : appuyer = souffler, tirer de côté = mettre en forme, à froid = tourner le soleil ---------- */
  const pr = $('#prise'); let g = null;
  pr.addEventListener('pointerdown', e => { if (!V) return; g = { x: e.clientX, y: e.clientY, x0: e.clientX, id: e.pointerId, tire: false, az: P.az, minut: setTimeout(() => { if (g && !g.tire && surVerre(e.clientX, e.clientY)) appuyer(true); }, 160) }; });
  addEventListener('pointermove', e => { if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x;
    if (!g.tire && Math.abs(e.clientX - g.x0) > 7) { g.tire = true; clearTimeout(g.minut); appuyer(false); try { pr.setPointerCapture(g.id); } catch (_) {} }
    if (!g.tire) return; g.x = e.clientX;
    if (P.etape === 'froid') { P.az = borne(P.az + dx / innerWidth * 2.6, -1.25, 1.25); } else if (P.etape === 'chaud') { const w = monde(e.clientX, e.clientY), w0 = monde(e.clientX - dx, e.clientY), q = piece(), y = (w[1] - V.E.y) / q.h, s = Math.sign(w[0] || 1) * (w[0] - w0[0]) / Math.max(.3, q.rx) * .9;
      for (let k = 0; k <= N; k++) { const d = (U[k] - y) / .13; P.touches[k] = borne(P.touches[k] + s * Math.exp(-d * d) * (U[k] > .985 ? .6 : 1), -.42, .38); } P.onde = Math.min(1.8, P.onde + .02); cherche(); V.change(); mesures(); }
    reveille(); });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (g && e.pointerId === g.id) { clearTimeout(g.minut); g = null; appuyer(false); } });
  pr.addEventListener('contextmenu', e => e.preventDefault());

  /* ---------- forme, couleur, refroidir ---------- */
  const MOTS = { vase: 'Un vase. Le haut reste pris à la canne, il s’ouvre à la fin.', carafe: 'Une carafe. On resserre le col avant qu’il ne fige.', gobelet: 'Un gobelet. Pas trop d’air, sinon c’est un saladier.', coupe: 'Une coupe. Fermée pour l’instant : elle s’ouvre d’un coup, à la fin.', globe: 'Une boule. La plus simple à souffler, la plus dure à réussir ronde.' };
  function forme(f) { P.forme = f; P.vm = 0; P.cible = 1; P.onde = 1.8; for (const b of document.querySelectorAll('[data-f]')) b.setAttribute('aria-pressed', b.dataset.f === f); cherche(); P.tasse = P.air > plaf; mesures(); etapes(); dit(MOTS[f]); reveille(); }
  document.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => forme(b.dataset.f)));
  function vrille(o) { P.vrille = o; $('#vrille').setAttribute('aria-pressed', !!o); reveille(); }
  $('#vrille').addEventListener('click', () => { vrille(P.vrille ? 0 : 1); P.onde = 1.6; dit(P.vrille ? 'On le presse dans un moule à côtes et on tourne la canne. Au soleil, il va rayer toute la table.' : 'Lisse, alors.'); });
  function oxyde(i) { P.ox = i; document.querySelectorAll('.oxyde').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); if (P.etape === 'chaud') dit(`${OXYDES[i].nom[0].toUpperCase() + OXYDES[i].nom.slice(1)}. À cette chaleur tout est orange, la couleur se voit à froid.`); reveille(); }
  document.querySelectorAll('.oxyde').forEach((b, i) => b.addEventListener('click', () => oxyde(i)));
  $('#froid').addEventListener('click', () => { if (P.etape !== 'chaud') return; appuyer(false); if (P.tasse) { P.air = plaf; P.tasse = false; V.change(); } P.etape = 'pose'; $('#atelier').classList.add('pose'); P.k = 0; P.T0 = P.T; dit('On pose, on coupe la canne, on ouvre, et on attend demain matin.'); $('#gestes').hidden = true; $('#atelier').classList.replace('grand', 'dort') || $('#atelier').classList.add('dort'); for (const r of ['#formes', '#oxydes', '#jauge']) $(r).hidden = true; son.pose(); reveille(); });
  function fini() {
    P.etape = 'froid'; const q = piece(), o = OXYDES[P.ox], f = FORMES[P.forme].nom.toLowerCase(), t = q.mm < 2.2 ? 'Paroi de coquille d’œuf : au lave-vaisselle, jamais.' : q.mm > 5 ? 'Solide. Il survivra à un déménagement.' : 'Bien réparti. On voit que vous avez soufflé sans forcer.';
    dit(({ vase: q.cl > 120 ? 'Un vase pour un vrai bouquet.' : q.cl > 45 ? 'Un vase pour trois tulipes.' : 'Un vase pour une seule fleur.', carafe: q.cl > 80 ? 'Une carafe pour toute la table.' : 'Une carafe pour deux.', gobelet: q.cl > 45 ? 'Un gobelet pour très grande soif.' : 'Un bon gobelet.', coupe: 'Une coupe, pour les clémentines ou les clés.', globe: 'Une boule presque ronde.' })[P.forme] + ' ' + t);
    $('#cotes').innerHTML = `<span>${nb(q.haut, 1)} cm de haut</span><span>${cont(q.cl)}</span><span>paroi ${nb(q.mm, 1)} mm</span><span>${o.nom}${P.vrille ? ', torsadé' : ''}</span>`; $('#resultat').hidden = false; $('#aide').hidden = true; $('#atelier').classList.remove('grand', 'dort', 'pose'); $('#atelier').classList.add('froid'); html.style.setProperty('--a', o.a); $('h1').textContent = 'Le lendemain matin.'; $('#lieu').textContent = 'Il est froid. Faites glisser : le soleil tourne.'; plan(); }
  function refaire(p) { Object.assign(P, { air: p ? p.air : 3, T: p ? 1010 : 1130, m: 0, cible: p ? 1 : 0, vm: 0, tasse: false, etape: 'chaud', k: 0, onde: 1.6, haut: 1, vr: 0, touches: new Float32Array(N + 1) }); vrille(p && p.vrille ? 1 : 0); html.style.removeProperty('--a'); $('h1').textContent = 'Allez-y, soufflez.'; $('#lieu').textContent = LIEU; $('#resultat').hidden = true; $('#gestes').hidden = false; for (const r of ['#formes', '#oxydes', '#jauge']) $(r).hidden = false;
    $('#aide').hidden = false; $('#atelier').classList.remove('froid', 'dort', 'pose'); if (p) { oxyde(p.ox); forme(p.forme); dit(`${p.nom}, ${p.forme === 'carafe' || p.forme === 'coupe' ? 'prête' : 'prêt'} à refroidir. Vous pouvez encore souffler ou tirer les bords.`); } else { P.forme = 'vase'; cherche(); document.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', false)); dit('On retourne au four, 560 grammes tout neufs.'); } etapes(); reveille(); }
  $('#encore').addEventListener('click', () => refaire());
  document.querySelectorAll('.refaire').forEach(b => b.addEventListener('click', () => { refaire(PIECES[b.dataset.i]); $('#atelier').scrollIntoView(); }));
  function etapes() { const o = P.air > 16; $('#formes').inert = !o; $('#oxydes').inert = !o; $('#froid').hidden = !(P.air > 16 && (P.cible || P.m > .5)); $('#atelier').classList.toggle('grand', P.etape === 'chaud' && P.air > 60); bs.firstElementChild.textContent = o ? 'Souffler encore' : 'Maintenir pour souffler'; }

  /* ---------- la fiche ---------- */
  function plan() {
    $('#chapeau').textContent = P.etape === 'froid' || P.air > 16 ? 'Le plan de ce que vous avez soufflé en haut de la page. On vous dit si c’est faisable, en combien de temps et à quel prix.' : 'Un exemple, en attendant le vôtre : soufflez en haut de la page et votre plan se dessine ici.';
    const p = P.etape === 'froid' || P.air > 16 ? { ...P } : { air: 235, forme: 'vase', ox: 1, touches: P.touches }, q = calcule(p), pt = innerWidth < 900, k = Math.min(420 / q.h, (pt ? 165 : 210) / q.rx, 170), x = pt ? 240 : 285, y = pt ? 478 : 490, o = OXYDES[p.ox], f = a => `${(x + a[0] * k).toFixed(1)} ${(y - a[1] * k).toFixed(1)}`, gg = a => `${(x - a[0] * k).toFixed(1)} ${(y - a[1] * k).toFixed(1)}`, I = q.I.slice(0, -3), O = q.O.slice(0, -1);
    const T = 'font-family="Hanken,Arial" font-size="' + (pt ? 30 : 19) + '" fill="#13201c"', rx = q.rx * k, hh = q.h * k;
    $('#plan').innerHTML = `<path d="M${O.map(gg).join('L')}L${gg([0, q.h])}L${gg([0, 0])}Z" fill="${o.c}" fill-opacity=".16"/><path d="M${O.map(gg).join('L')}" fill="none" stroke="#13201c" stroke-width="2"/><path d="M${O.map(f).join('L')}L${[...I].reverse().map(f).join('L')}Z" fill="${o.c}" fill-opacity=".75" stroke="#13201c" stroke-width="2" stroke-linejoin="round"/>
<path d="M${x} ${y + 20}V${y - hh - 26}" stroke="#13201c" stroke-width="1.2" stroke-dasharray="14 5 3 5"/><path d="M${x + rx + 46} ${y}V${y - hh}M${x + rx + 38} ${y}h16M${x + rx + 38} ${y - hh}h16M${x - rx} ${y + 44}H${x + rx}M${x - rx} ${y + 36}v16M${x + rx} ${y + 36}v16" stroke="#13201c" stroke-width="1.2" fill="none"/>
<text x="${x + rx + 60}" y="${y - hh / 2 + (pt ? 10 : 6)}" ${T}>${nb(q.haut, 1)} cm</text><text x="${x}" y="${y + (pt ? 76 : 66)}" text-anchor="middle" ${T}>Ø ${nb(q.large, 1)} cm</text>`;
    $('#plan1').textContent = `${FORMES[p.forme].nom}, ${o.nom}${p.vrille ? ', torsadé' : ''}`; $('#plan2').textContent = `${cont(q.cl)}, ${nb(560)} g`; }
  plan();
  document.querySelectorAll('[data-stage]').forEach((b, i) => b.addEventListener('click', () => { $('#form').elements.choix.selectedIndex = i + 1; $('#fiche').scrollIntoView(); setTimeout(() => $('#form').elements.prenom.focus({ preventScroll: true }), lent ? 0 : 700); }));
  $('#form').addEventListener('submit', e => { e.preventDefault(); const f = e.target.elements, m = $('#merci'); m.hidden = false; if (!f.prenom.value.trim()) { m.textContent = 'Il manque votre prénom.'; f.prenom.focus(); return; } if (!/^\S+@\S+\.\S+$/.test(f.mail.value)) { m.textContent = 'L’adresse e-mail a l’air incomplète.'; f.mail.focus(); return; }
    m.textContent = `Merci ${f.prenom.value.trim()}. Le plan (${$('#plan1').textContent.toLowerCase()}, ${$('#plan2').textContent}) partirait à l’atelier avec votre message. Ce site est une démonstration : rien n’a été envoyé.`; });

  /* ---------- menu, en-tête ---------- */
  const bm = $('.bm'); const menu = o => { html.classList.toggle('menu', o); bm.setAttribute('aria-expanded', o); bm.textContent = o ? 'Fermer' : 'Menu'; }; bm.addEventListener('click', () => menu(!html.classList.contains('menu'))); $('#nav').addEventListener('click', () => menu(false)); addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

  /* ---------- la lampe ---------- */
  const L = { on: 0, but: 0, tire: 0, v: 0 }, co = $('#cordon'), cp = co.querySelector('path'), cg = co.querySelector('g'); let gl_ = null;
  function cordon() { const h = co.clientHeight - 60, y = h + L.tire; cp.setAttribute('d', `M36 -4C${36 + L.v * .3} ${y * .4} ${36 - L.v * .2} ${y * .7} 36 ${y}`); cg.setAttribute('transform', `translate(36 ${y})`); }
  const bascule = () => { L.but = L.but ? 0 : 1; co.setAttribute('aria-pressed', !!L.but); $('#tsoir').textContent = L.but ? 'Voilà votre mur.' : 'Tirez le cordon.'; $('#soir').classList.toggle('on', !!L.but); son.clic(); reveille(); };
  co.addEventListener('pointerdown', e => { gl_ = { y: e.clientY, max: 0 }; try { co.setPointerCapture(e.pointerId); } catch (_) {} });
  co.addEventListener('pointermove', e => { if (!gl_) return; L.tire = borne(e.clientY - gl_.y, 0, 90); gl_.max = Math.max(gl_.max, L.tire); if (gl_.max > 46 && !gl_.fait) { gl_.fait = true; bascule(); } reveille(); });
  for (const t of ['pointerup', 'pointercancel']) co.addEventListener(t, () => { if (!gl_) return; if (!gl_.fait && gl_.max < 6 && t === 'pointerup') { L.tire = 40; bascule(); } gl_ = null; reveille(); });
  co.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); L.tire = 40; bascule(); } });

  const pleins = [...document.querySelectorAll('.plein')];
  const tt = $('header'); let ya = 0; function tete() { const y = scrollY; if (Math.abs(y - ya) > 6) { tt.classList.toggle('cache', y > ya && y > innerHeight * .6); ya = y; } let s = false; for (const x of pleins) { const r = x.getBoundingClientRect(); if (r.top < 40 && r.bottom > 40) s = true; } tt.classList.toggle('pose', s); }

  if (!V) { $('#chapeau').textContent = 'Un vase de la maison, pour l’exemple. Décrivez le vôtre : on vous dit si c’est faisable, en combien de temps et à quel prix.'; $('#direct').hidden = true; html.classList.add('nuit'); addEventListener('scroll', tete, { passive: true }); tete(); return; }

  /* ---------- le chiffre peint au mur : la température, plus grasse quand elle monte ---------- */
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 416; const cx = cv.getContext('2d'); let ecrit = '', change = 0;
  function chiffre(T, x, y, l) {
    const t = nb(Math.max(20, Math.round(T))) + '°', w = Math.round(mix(440, 900, borne((T - 20) / 1080)) / 10) * 10, vu = Math.round(255 * dou((T - 24) / 130)), k = t + w; if (k !== ecrit) { ecrit = k; change = 5; cx.fillStyle = '#000'; cx.fillRect(0, 0, 1024, 416); cx.fillStyle = `rgb(${vu},${vu},${vu})`; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; cx.font = `${w} 380px Anybody,Arial`; const m = cx.measureText(t).width; cx.save(); cx.translate(512, 350); const e = Math.min(1, 980 / m); cx.scale(e, 1); cx.fillText(t, 0, 0); cx.restore(); V.mot(cv, x, y, l, l * 416 / 1024); } else V.placeMot(x, y); }

  /* ---------- cadrage et image ---------- */
  let W = 0, H = 0, tel = false, q_ = +Q.get('q') || .7, actif = null, eveil = 0, dernier = 0, pose = 0, reel = 0;
  const vues = [...document.querySelectorAll('[data-vue]')];
  function taille() { const c = $('#verre'); W = c.clientWidth; H = c.clientHeight; tel = W / H < .8; appliqueTaille(q_); reveille(); }
  function appliqueTaille(q) { const r = devicePixelRatio || 1, d = Math.min(r, 2) * q, e = Math.min(r, tel ? 3 : 2); V.taille(W * d, H * d, W * e, H * e); }
  function cadre(v, p) {
    const K = V.E.cam, a = W / H; K.but = [0, 1.5, 0]; K.az = 0;
    if (tel) { K.fov = 31; K.d = 9.6; K.el = .10; K.cx = 0; K.cy = -.052; if (H < 700 && v === 'atelier' && P.etape === 'chaud') { const k = borne(P.m); K.d = mix(9.6, 10.9, k); K.cy = mix(-.052, -.082, k); } if (v === 'atelier' && P.etape !== 'chaud') { const k = P.etape === 'froid' ? 1 : dou((P.k - .5) / .5); K.d = mix(9.6, 11.1 * Math.max(1, V.piece.h / 2.3), k); K.cy = mix(-.052, H < 760 ? -.10 : -.082, k); } } else { K.fov = a > 1.2 ? 23 : 27; K.d = 9.8; K.el = .09; K.cx = a > 1.2 ? -.031 * a : -.03; K.cy = -.012; }
    if (v === 'four') { K.el = mix(.10, .30, dou(p)); K.d = tel ? mix(9.8 * Math.max(1, V.piece.h / 2.35), 10.4, dou(p)) : 9.2; K.but = [0, mix(1.35, .75, dou(p)), 0]; K.cx = 0; K.cy = tel ? -.075 : 0; }
    if (v === 'soir') { K.but = [0, tel ? 1.7 : 1.75, 0]; K.cx = tel ? 0 : -.05 * a; K.cy = tel ? -.05 : 0; K.el = .06; K.d = tel ? 9.9 : 9.6; } }
  function monde(x, y) { const K = V.E.cam, f = Math.tan(K.fov * Math.PI / 360), px = (x / W * 2 - 1) * W / H * f + K.cx, py = (1 - y / H * 2) * f + K.cy, s = Math.sin(K.el), c = Math.cos(K.el), dy = py * c - s, dz = -py * s - c, oy = K.but[1] + s * K.d, oz = c * K.d, t = -oz / dz; return [px * t, oy + dy * t]; }
  function surVerre(x, y) { const w = monde(x, y), q = piece(); return Math.abs(w[0]) < q.rx + .25 && w[1] > V.E.y - .25 && w[1] < V.E.y + q.h + .2; }
  const reveille = () => { eveil = performance.now(); }; window.addEventListener('scroll', () => reveille(), { passive: true });

  const E = V.E; let avant = '', dernierDit = 0, camAv = 0;
  function image(t) {
    requestAnimationFrame(image); if (html.classList.contains('menu')) return;
    const dt = Math.min(.05, Math.max(0, (t - dernier) / 1000)); const brut = t - dernier; dernier = t; reel = Math.min(.3, Math.max(0, brut / 1000));
    // quelle fenêtre est ouverte sur l'atelier ?
    let v = null, best = 40; for (const s of vues) { const r = s.getBoundingClientRect(), h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); if (h > best) { best = h; v = s; } }
    tete(); if (!v) { P.appuie && appuyer(false); return; }
    const nom = v.dataset.vue, r = v.getBoundingClientRect(), p = borne(-r.top / Math.max(1, r.height - innerHeight)); if (nom !== actif) { actif = nom; V.change(); avant = ''; }
    if (nom === 'atelier') atelier(dt, t); else if (nom === 'four') four(p); else soir(dt);
    cadre(nom, p); html.classList.toggle('nuit', E.nuit > .5); html.style.setProperty('--vis', dou((Math.abs(E.nuit - .5) - .14) / .26).toFixed(3));
    const Tm = E.T[0]; if (nom === 'soir') V.placeMot(0, -60); else chiffre(Tm, tel ? 0 : nom === 'four' ? 0 : .34, nom === 'four' ? (tel ? 1.75 : 1.42) : tel ? 2.02 : 1.98, tel ? 3.05 : nom === 'four' ? 4.7 : 4.9); if (nom === 'soir') ecrit = '';
    const cle = [nom, W, H, E.air, E.m, E.T[0].toFixed(1), E.nuit.toFixed(3), E.y.toFixed(3), E.tour.toFixed(3), E.soleil[0].toFixed(3), E.ampoule.toFixed(3), E.fond.toFixed(3), E.serre.toFixed(3), E.teinte, E.canne.toFixed(2), E.cam.el.toFixed(3), E.cam.d.toFixed(2), P.onde.toFixed(3), P.vr.toFixed(3)].join();
    if (cle !== avant) { avant = cle; pose = 0; if (V.toileQ !== q_) { appliqueTaille(q_); V.toileQ = q_; } const cam = E.cam.d + E.cam.el * 9 + E.y * 3 + E.cam.but[1] * 3, dv = Math.abs(cam - camAv) * 6; camAv = cam; V.dessine('bouge', dv, change-- > 0 ? .36 : 0); mesure(brut); }
    else if (pose < 44 && t - eveil > 90) pose = V.dessine('fixe');   // plus rien ne bouge : les images s'additionnent, puis repos
  }
  // la finesse suit la puce : on essaie plus fin, on garde si la cadence tient ; un téléphone bridé à 30 images/s n'est pas un téléphone lent
  let cad = [], essai = null, haut = 1, bride = 0, calme = 0, rate = 0, q0 = q_;
  function mesure(b) { if (Q.has('q') || b > 400 || b < 2) return; cad.push(b); if (cad.length < 18) return; const m = cad.slice(4).sort((x, y) => x - y)[7]; cad = [];
    if (essai) { const e = essai; essai = null; if (e.s < 0) { if (m > e.m * .92) { if (++rate > 1) { bride = m; q_ = q0; rate = 0; return; } } else rate = 0; } else if (m > Math.max(16.9, e.m) * 1.22) { haut = q_ = e.q; return; } }
    if (m > Math.max(21, bride * 1.2) && q_ > .34) { if (!rate) q0 = q_; essai = { s: -1, m, q: q_ }; q_ = Math.max(.34, q_ * .82); calme = 0; }
    else if (q_ < haut && ++calme > 1) { essai = { s: 1, m, q: q_ }; q_ = Math.min(haut, q_ * 1.15); calme = 0; } }

  const vif = () => { const k = borne(7 / V.piece.mm, 1, 3.2); return OXYDES[P.ox].t.map(x => P.ox ? x * k : x); };
  const posee = () => mix(1.0, borne(3.32 - V.piece.H, .28, .66), borne(P.m));
  const calotte = s => { if (E.serre !== s) { E.serre = s; V.change(); } };
  function atelier(dt, t) {
    P.vr += (P.vrille - P.vr) * Math.min(1, dt * 3.2); if (Math.abs(P.vrille - P.vr) < .004) P.vr = P.vrille;
    Object.assign(E, { cotes: [.085 * P.vr, 3.2 * P.vr], lampe: 0, ampoule: 0, fond: 0, forme: P.forme, touches: P.touches, masse: 560 });
    if (P.etape === 'chaud') {
      P.souffle += ((P.appuie ? 1 : 0) - P.souffle) * Math.min(1, dt * 9); const a0 = P.air;
      if (P.souffle > .02 && P.air < plaf) { P.air = Math.min(plaf, P.air + (9 + P.air * .5) * P.souffle * dt); P.onde = Math.min(1.5, P.onde + dt * .5); V.change(); }
      P.T = Math.max(985, P.T - dt * (3 + (P.souffle > .1 ? 16 : 0))); if (P.cible && P.m < .999) { P.vm += ((1 - P.m) * 60 - P.vm * 13) * dt; P.m = borne(P.m + P.vm * dt, 0, 1.02); V.change(); if (Math.abs(1 - P.m) < .002 && Math.abs(P.vm) < .02) P.m = 1; mesures(); }
      if (!P.cible && P.m) { P.m = 0; V.change(); }
      if (P.tasse) { P.air += (plaf - P.air) * Math.min(1, dt * 6); if (P.air - plaf < .4) { P.air = plaf; P.tasse = false; } P.onde = Math.max(P.onde, 1.3); V.change(); mesures(); }
      if (a0 !== P.air) { mesures(); etapes(); if (t - dernierDit > 700 && P.appuie && P.m < .5) { dernierDit = t; dit(P.air < 16 ? 'Doucement, il est encore lourd.' : P.air < 70 ? 'Voilà, il prend l’air. Gardez le rythme.' : P.air < 160 ? 'Il s’amincit. Vous voyez clair au milieu ?' : P.air < plaf - 1 ? 'Encore un peu, pas beaucoup.' : 'Stop ! Plus fin, il éclate. Choisissez une forme.'); } }
      if (P.air >= plaf && P.appuie) { appuyer(false); dit(P.m > .5 ? (P.forme === 'gobelet' ? 'Stop ! Au-delà, c’est un saladier.' : 'Stop ! Plus gros, il ne tient plus au bout de la canne.') : 'Stop ! Plus fin, il éclate. Choisissez une forme.'); }
      bs.style.setProperty('--s', P.souffle.toFixed(3)); P.onde += (1 - P.onde) * Math.min(1, dt * 1.4); if (!lent) P.tour += dt * (.55 + P.souffle * .5); P.haut += (1 - P.haut) * Math.min(1, dt * 5);
      piece(); calotte(1); Object.assign(E, { nuit: 1, four: 1, collee: true, y: posee() * P.haut + (1 - P.haut) * 3, onde: P.onde, soleil: [P.az, -.62, -.36] }); E.T = [P.T, 42, 34]; if (g && g.tire) V.change();
    } else if (P.etape === 'pose') {
      P.k = Math.min(1, P.k + reel / (lent ? 1.2 : 5.2)); const k = P.k, d = dou(k / .15); piece(); if (!P.k0) { P.k0 = true; P.y0 = E.y; P.h0 = V.piece.H; } calotte(k >= 1 ? 0 : 1 - dou((k - .15) / .13)); const y0 = P.y0; P.T = mix(P.T0, 20, 1 - (1 - dou((k - .10) / .82)) ** 1.6); if (P.m !== 1) { P.m = 1; V.change(); }
      Object.assign(E, { nuit: 1 - dou((k - .14) / .66), four: 1 - dou((k - .10) / .62), collee: k < .15, y: y0 * (1 - d), canne: P.h0 - .1 + 4 * dou((k - .15) / .3), onde: 1 - .55 * k, soleil: [mix(P.az - .5, P.az, dou((k - .3) / .7)), mix(-.30, -.62, dou((k - .3) / .7)), -.36] }); E.T = [P.T, 42 * (1 - k), 34 * (1 - k)]; if (!lent) P.tour += dt * .55 * (1 - d);
      if (k >= .15 && !P.toc) { P.toc = true; son.toc(); } if (k >= 1) { P.toc = P.k0 = false; fini(); }
    } else { calotte(0); Object.assign(E, { nuit: 0, four: 0, collee: false, canne: 30, y: 0, onde: .45, soleil: [P.az, -.62, -.36] }); E.T = [20, 0, 0]; }
    E.air = P.air; E.m = P.m; E.tour = P.tour; E.teinte = vif(); }

  const paliers = [...document.querySelectorAll('.palier')]; let palier = -1;
  function four(p) {   // le défilement est le thermostat
    const B = [[0, 20], [.08, 20], [.24, 480], [.42, 480], [.57, 750], [.77, 750], [.93, 1100], [1, 1100]]; let i = 1; while (i < B.length - 1 && p > B[i][0]) i++; const T = mix(B[i - 1][1], B[i][1], borne((p - B[i - 1][0]) / (B[i][0] - B[i - 1][0]))), a = P.air > 16 ? P.air : 200;
    const n = T < 250 ? 0 : T < 620 ? 1 : T < 930 ? 2 : 3; if (n !== palier) { palier = n; paliers.forEach((x, i) => x.classList.toggle('vu', i === n)); }
    const f = T < 750 ? .43 * borne((T - 600) / 150) : .43 + .57 * borne((T - 750) / 330); if (E.serre) E.serre = 0; Object.assign(E, { cotes: [.085 * P.vrille, 3.2], lampe: 0, ampoule: 0, air: a, m: 1, forme: P.air > 16 ? P.forme : 'vase', touches: P.touches, masse: 560, fond: Math.round(f * 160) / 160, nuit: dou((T - 470) / 318), four: 0, collee: false, canne: 30, y: 0, onde: .45 + .35 * f, tour: P.tour, soleil: [mix(P.az, .5, .6), -.62, -.36] }); E.T = [T, 22 * f, 0]; if (E.fond !== four.f) { four.f = E.fond; V.change(); } E.teinte = vif(); }

  function soir(dt) { if (E.serre) { E.serre = 0; V.change(); } L.on += (L.but - L.on) * Math.min(1, dt * 11); if (Math.abs(L.but - L.on) < .004) L.on = L.but; if (!gl_) { const x = L.tire; L.vt = (L.vt || 0) + (-x * 260 - (L.vt || 0) * 13) * dt; L.tire += L.vt * dt; if (Math.abs(L.tire) < .2 && Math.abs(L.vt) < 2) L.tire = L.vt = 0; } L.v = L.tire; cordon();
    Object.assign(E, { lampe: 1, ampoule: L.on, air: 210, m: 1, forme: 'globe', touches: vide, masse: 760, fond: 0, nuit: 1, four: .34 * (1 - L.on), collee: false, y: tel ? 1.05 : .95, onde: .6, cotes: [.12, 3.2], tour: .6 }); E.T = [20, 0, 0]; E.teinte = vif(); }
  const vide = new Float32Array(N + 1);


  /* ---------- de vrais bruits, seulement quand on fait un geste ---------- */
  function Sons() { let c = null; const B = {}, PERIODE = 1.05; let sf = null, gs = null; const pret = () => { if (c) { if (c.state === 'suspended') c.resume(); return true; } try { c = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; } for (const n of ['souffle', 'pose', 'clic']) fetch(`son/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => c.decodeAudioData(b)).then(b => { B[n] = b; if (n === 'souffle' && P.appuie) S.souffle(true); }).catch(() => {}); return true; };
    const joue = (n, v = 1, r = 1) => { if (!pret() || !B[n]) return; const s = c.createBufferSource(), a = c.createGain(); s.buffer = B[n]; s.playbackRate.value = r; a.gain.value = v; s.connect(a).connect(c.destination); s.start(); };
    const S = { souffle(o) { if (!pret()) return; if (o) { if (sf || !B.souffle) return; sf = c.createBufferSource(); gs = c.createGain(); sf.buffer = B.souffle; sf.loop = true; sf.loopStart = .6; sf.loopEnd = .6 + PERIODE; gs.gain.setValueAtTime(0, c.currentTime); gs.gain.linearRampToValueAtTime(.55, c.currentTime + .12); sf.connect(gs).connect(c.destination); sf.start(0, .1); } else if (sf) { const s = sf; gs.gain.cancelScheduledValues(c.currentTime); gs.gain.setTargetAtTime(0, c.currentTime, .07); s.stop(c.currentTime + .4); sf = null; } }, pose() { pret(); }, toc() { joue('pose', .7); }, clic() { joue('clic', .8); } }; return S; }

  addEventListener('resize', taille); taille(); mesures(); etapes(); cordon();
  const m = new Image(); m.onload = () => { V.mur(m); avant = ''; reveille(); }; m.src = 'img/mur.webp';
  (document.fonts && document.fonts.load ? Promise.all([document.fonts.load('900 100px Anybody', '1100°'), document.fonts.load('120 100px Anybody', '20°')]) : Promise.resolve()).catch(() => {}).then(() => { ecrit = ''; avant = ''; requestAnimationFrame(image); });
  $('#verre').addEventListener('webglcontextlost', e => { e.preventDefault(); html.classList.add('sans'); });
  window.__v = { V, P, E, L, refaire, forme, oxyde, fini, PIECES, OXYDES, reveille, set q(x) { q_ = x; } };
})();
