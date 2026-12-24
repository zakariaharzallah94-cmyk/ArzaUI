/* À changer ici : le nom de l'agence et l'adresse qui reçoit les demandes */
const NOM = 'Renfort', EMAIL = '';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
$$('[data-nom]').forEach(e => e.textContent = NOM);
const POLES = [['sales', 'Sales', 'en sales'], ['juridique', 'Juridique', 'en juridique'], ['strategie', 'Stratégie', 'en stratégie'], ['marketing', 'Marketing', 'en marketing'], ['finance', 'Finance', 'en finance'], ['operations', 'Opérations', 'aux opérations']];
const ico = (n, c = 24) => `<svg viewBox="0 0 ${c} ${c}"><use href="#i-${n}"/></svg>`;
const donnees = f => fetch(f).then(r => r.json());

/* ---------- plongée ---------- */
const T = window.Tourbillon, plo = $('#plongee'), acc = $('.accroche'), mots = $$('.mots span'), tete = $('.tete');
donnees('hommes.json').then(j => T.ok && T.charge(j)); if (calme) T.calme = true;
const fixe = calme || !T.ok; document.documentElement.classList.toggle('fixe', fixe); let cotes = {}; const mesure = () => { cotes = {vh: innerHeight, plo: plo.offsetHeight, scene: $('.scene').offsetHeight, corps: $('main').offsetTop, poles: $('#poles').getBoundingClientRect().top + scrollY, ph: $('#poles').offsetHeight}; };
mesure(); new ResizeObserver(mesure).observe(document.body); addEventListener('resize', mesure);
const DIR = [[-.62, -.34], [.52, .40], [-.40, .46], [.60, -.30], [-.56, .16], [.36, -.50]];
T.apres = p => {
  const o = 1 - ss(.012, .075, p); acc.style.opacity = o; acc.style.visibility = o < .01 ? 'hidden' : ''; acc.style.transform = `translateY(${-p * 420}px)`;
  const L = innerWidth, H = cotes.scene; const pt = L < 760, fx = pt ? .32 : .62, ec = pt ? .38 : .22; mots.forEach((m, i) => { const a = (p - .26 - i * .046) / .2; if (a <= 0 || a >= 1) { if (m.style.opacity !== '0') m.style.opacity = 0; return; } const e = .20 / (1.04 - a * .92), k = Math.min(1, L / 900 + .45); m.style.opacity = ss(pt ? .24 : .08, pt ? .44 : .3, a) * (1 - ss(.74, .96, a)); m.style.transform = `translate(-50%,-50%) translate(${DIR[i][0] * (e + ec) * L * fx}px,${(L < 760 ? Math.sign(DIR[i][1]) * Math.max(.36, Math.abs(DIR[i][1])) : DIR[i][1]) * (e + ec) * H * (pt ? .64 : .72)}px) scale(${L < 760 ? Math.max(.42, e * k) : e * k})`; }); };
let dy = 0;
const defile = () => { const y = scrollY, fin = cotes.plo - cotes.scene - cotes.vh * .10; if (T.cible) T.cible.p = calme ? 0 : cl(y / fin); T.actif = y < cotes.plo; const pas = y - dy;
  tete.classList.toggle('clair', y > (fixe ? cotes.plo - cotes.scene + 40 : fin * .72) && !(y > cotes.poles - 40 && y < cotes.poles + cotes.ph - 70)); if (Math.abs(pas) > 6) { tete.classList.toggle('cache', pas > 0 && y > cotes.vh * .5); dy = y; } };
addEventListener('scroll', defile, {passive: true}); defile();

/* ---------- petites touches : place qui se remplit, menu, lumière des cartes ---------- */
{ const pu = $('.puce.deux'), ou = $('[data-ou]'); let n = 1;
  const basculer = () => { if (!T.actif || document.hidden || scrollY > cotes.vh * .3) return; const vide = !pu.classList.contains('vide'); if (vide) { n = n % 5 + 1; setTimeout(() => { pu.style.setProperty('--k', n); pu.style.setProperty('--dy', n % 2 ? '-10px' : '-5px'); $('[data-qui]').textContent = POLES[n][1]; }, 350); } pu.classList.toggle('vide', vide); ou.textContent = vide ? 'Place libre' : 'Dans l’équipe'; };
  if (calme) { pu.classList.remove('vide'); ou.textContent = 'Dans l’équipe'; } else setInterval(basculer, 2300);
  if (matchMedia('(hover:hover) and (pointer:fine)').matches && !calme) {
    plo.addEventListener('pointermove', e => { acc.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3)); acc.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3)); }, {passive: true});
    $$('.carte').forEach(c => { c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--gx', x * 100 + '%'); c.style.setProperty('--gy', y * 100 + '%'); c.style.transform = `perspective(1200px) rotateX(${(.5 - y) * 3.2}deg) rotateY(${(x - .5) * 3.2}deg)`; }, {passive: true}); c.addEventListener('pointerleave', () => { c.style.transform = ''; }); }); }
  const nav = $('.tete nav'), m = $('b', nav), liens = $$('a', nav); let la = null;
  const va = a => { m.style.opacity = a ? 1 : 0; if (a) { m.style.width = a.offsetWidth + 'px'; m.style.transform = `translateX(${a.offsetLeft}px)`; } };
  liens.forEach(a => a.addEventListener('pointerenter', () => va(a))); nav.addEventListener('pointerleave', () => va(la));
  const so = new IntersectionObserver(es => { es.forEach(e => { e.target._la = e.isIntersecting; }); la = liens.find(a => $(a.hash)._la) || null; va(la); }, {rootMargin: '-45% 0px -50% 0px'}); liens.forEach(a => so.observe($(a.hash))); }

/* ---------- apparitions ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); (e.target._vu || []).forEach(f => f()); } }), {threshold: .28, rootMargin: '0px 0px -6% 0px'});
const auVu = (e, f) => (e._vu ||= []).push(f);
{ const p = $('.pourquoi'); auVu(p, () => setTimeout(() => $('[data-compte]').textContent = 'Au complet', 2300)); }
{ const e = $('[data-frappe]'), t = e.dataset.frappe; if (calme) e.textContent = t; else auVu(e.closest('.carte'), () => { let i = 0; const k = () => { e.textContent = t.slice(0, ++i); if (i < t.length) setTimeout(k, 46 + Math.random() * 60); }; setTimeout(k, 500); }); }
{ const s = $('[data-jauge]'), N = 41, etat = $('[data-etat]'); let h = ''; for (let i = 0; i < N; i++) { const a = Math.PI * (1 - i / (N - 1)) , c = Math.cos(a), n = Math.sin(a); h += `<path d="M${120 + c * 98} ${116 - n * 98}L${120 + c * 112} ${116 - n * 112}" stroke="#084a7d" stroke-opacity=".22" stroke-width="3.400" stroke-linecap="round"/>`; } s.innerHTML = h + '<path d="M36 118a84 84 0 0 1 168 0Z" fill="#084a7d"/><g data-aig style="transform-origin:120px 116px"><path d="M120 24l5 13h-10z" fill="#07203c"/></g>'; const tr = $$('path[stroke]', s), ai = $('[data-aig]', s);
  const pose = v => { ai.style.transform = `rotate(${-90 + v * 180}deg)`; tr.forEach((t, i) => { const on = i / (N - 1) <= v; t.style.strokeOpacity = on ? 1 : .22; }); etat.textContent = v < .3 ? 'Arrivée' : v < .72 ? 'En route' : 'Dans l’équipe'; }; pose(calme ? .86 : .04);
  if (!calme) auVu(s.closest('.carte'), () => { const d = performance.now() + 350; const k = n => { const t = cl((n - d) / 2600); pose(.04 + .82 * (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)); if (t < 1) requestAnimationFrame(k); }; requestAnimationFrame(k); }); }
$$('[data-vu]').forEach(e => io.observe(e));

/* ---------- arcs de tirets ---------- */
const toiles = []; const tio = new IntersectionObserver(es => es.forEach(e => { const t = toiles.find(t => t.c === e.target); t.on = e.isIntersecting; if (t.on) boucle(); }), {rootMargin: '80px'});
const taille = (c, max = 2) => { const d = Math.min(devicePixelRatio || 1, max), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return d; };
$$('[data-arcs]').forEach(c => { const [ax, ay] = c.dataset.arcs.split(',').map(Number), g = c.getContext('2d'), R = []; for (let i = 0; i < 26; i++) { const r = .22 + i * .052 + (i * 7919 % 13) * .0016, n = 14 + (i * 31 % 9), l = []; let a = i * 1.7; for (let k = 0; k < n; k++) { const u = .02 + ((i * 97 + k * 53) % 29) / 29 * .055; l.push([a, a + u / r * .55]); a += u / r * .55 + .016 / r + (((i * 13 + k * 17) % 7) === 0 ? .5 : 0); } R.push({r, l, v: (.010 + (i * 37 % 11) * .0014) * (i % 2 ? 1 : .7), o: .25 + (i * 41 % 10) / 14}); }
  toiles.push({c, f: t => { const d = taille(c, 1.6), w = c.width, h = c.height, S = Math.max(w, h * 1.4); g.clearRect(0, 0, w, h); g.lineWidth = 3.4 * d; g.strokeStyle = '#7fd3e6'; for (const q of R) { g.globalAlpha = q.o * .62; g.beginPath(); for (const [a, b] of q.l) { const A = a + t * q.v; g.moveTo(ax * w + Math.cos(A) * q.r * S, ay * h + Math.sin(A) * q.r * S); g.arc(ax * w, ay * h, q.r * S, A, b + t * q.v); } g.stroke(); } }}); });

/* ---------- les métiers : nuage de points ---------- */
const DIT = ['Prospecter, relancer, signer. Et ne plus laisser refroidir une demande.', 'Contrats, statuts, conformité. Quelqu’un lit avant que vous signiez.', 'Où aller, dans quel ordre, et ce qu’on laisse de côté.', 'Que les bons clients vous voient, et comprennent en une phrase.', 'Où part l’argent, quand il rentre, combien de temps il reste.', 'Que la maison tourne, même quand vous n’êtes pas là.'];
let metier = 0, auMetier = () => {}, choisirMetier;
{ const sec = $('#poles'), c = $('#nuage'), g = c.getContext('2d'), place = $('.vitrine .place'), dit = $('[data-dit]'), liste = $('.liste'), TOUR = 4200; liste.style.setProperty('--tour', TOUR + 'ms');
  POLES.forEach(([id, nom]) => { const l = document.createElement('li'); l.innerHTML = `<button>${ico(id)}${nom}</button>`; liste.append(l); }); const lis = [...liste.children];
  const N = 3000, D = new Float32Array(N * 3), C = new Float32Array(N * 3); let O = null, but = null, u = 1, ici = -1, auto = !calme, reste = TOUR, sx = 0, sy = 0, sf = 0, sc = 0; const oct = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  donnees('objets.json').then(j => { O = Object.values(j).map(o => { const p = new Uint16Array(oct(o.p).buffer), t = oct(o.t), r = new Float32Array(N * 3); for (let n = 0; n < N; n++) { r[3 * n] = p[2 * n] / 51000 - .5; r[3 * n + 1] = p[2 * n + 1] / 51000 - .5; r[3 * n + 2] = t[n] / 255; } return r; }); but = O[ici]; D.set(but); C.set(but); });
  const mettre = i => { if (i === ici) return; ici = metier = i; lis.forEach((l, n) => { l.classList.toggle('ici', n === i); $('button', l).setAttribute('aria-pressed', n === i); }); dit.textContent = DIT[i]; if (O) { D.set(C); but = O[i]; u = calme ? 1 : 0; } reste = TOUR; auMetier(); };
  choisirMetier = i => { auto = false; liste.classList.remove('auto'); mettre(i); };
  lis.forEach((l, i) => { const b = $('button', l); b.onclick = () => choisirMetier(i); b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && choisirMetier(i)); });
  sec.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = c.getBoundingClientRect(); sx = e.clientX - r.left; sy = e.clientY - r.top; sc = 1; }, {passive: true}); sec.addEventListener('pointerleave', () => sc = 0);
  liste.classList.toggle('auto', auto); mettre(0);
  toiles.push({c, f: (t, dt) => { if (!O) return; if (auto && (reste -= dt * 1000) <= 0) mettre((ici + 1) % 6); if (u < 1) u = Math.min(1, u + dt / 1.25); sf += (sc - sf) * (1 - Math.exp(-dt * 5));
    const d = taille(c, 2), w = c.width, h = c.height, S = Math.min(place.clientWidth, place.clientHeight * 1.06) * d, cx = (place.parentElement.offsetLeft + place.offsetLeft + place.clientWidth / 2) * d, cy = (place.parentElement.offsetTop + place.offsetTop + place.clientHeight / 2) * d, ray = S * .17, r0 = S / 640 * (S / d < 420 ? 1.15 : 1); g.clearRect(0, 0, w, h); const clair = new Path2D(), fonce = new Path2D();
    for (let n = 0; n < N; n++) { const j = 3 * n; let x = but[j], y = but[j + 1], to = but[j + 2]; if (u < 1) { const q = (n * 7919 % 997) / 997, v = cl(u * 1.45 - q * .45), e = v * v * (3 - 2 * v), m = Math.sin(v * Math.PI); x = D[j] + (x - D[j]) * e; y = D[j + 1] + (y - D[j + 1]) * e; to = D[j + 2] + (to - D[j + 2]) * e; if (m > .001) { const an = m * (.9 + q * .9), si = Math.sin(an), co = Math.cos(an), z = 1 + m * (.12 + q * .4), xx = (x * co - y * si) * z; y = (x * si + y * co) * z * (1 - .3 * m); x = xx; } } C[j] = x; C[j + 1] = y; C[j + 2] = to;
      const b = Math.sin(t * .9 + (n * 7919 % 997) / 25 + x * 5) * .0016; let px = cx + (x + b) * S, py = cy + (y + b * .7) * S; if (sf > .01) { const dx = px - sx * d, dy = py - sy * d, l = Math.hypot(dx, dy); if (l < ray) { const p = (1 - l / ray) ** 2 * ray * .5 * sf; px += dx / (l + 1) * p; py += dy / (l + 1) * p; } }
      const r = (.95 + 1.75 * to) * r0, P = to > .36 ? clair : fonce; P.moveTo(px + r, py); P.arc(px, py, r, 0, 6.2832); }
    g.fillStyle = '#5cb9d3'; g.fill(fonce); g.fillStyle = '#f2fbfd'; g.fill(clair); }}); }

/* ---------- situations ---------- */
{ const Q = [['On a des clients intéressés. Personne n’a le temps de les rappeler.', 0], ['On signe des contrats qu’aucun de nous ne sait vraiment relire.', 1], ['On fait dix choses à la fois. On ne sait plus laquelle compte.', 2], ['Notre produit est bon. Personne ne le sait.', 3], ['Je découvre notre trésorerie en ouvrant l’appli de la banque.', 4], ['Si je prends une semaine, tout s’arrête.', 5]];
  const carte = ([q, p]) => `<div class="mot"><q>${q}</q><div>${ico(POLES[p][0])}<span>${POLES[p][1]}</span></div></div><div class="hach"></div>`; $('[data-rangs]').innerHTML = [[0, 1, 2], [3, 4, 5]].map(o => { const h = o.map(i => carte(Q[i])).join(''); return `<div class="rang">${h}<div style="display:contents" aria-hidden="true">${h}${h}${h}</div></div>`; }).join(''); }

/* ---------- composer son équipe ---------- */
{ const cote = $('.cote'), plan = $('.plan'), fils = $('svg.fils'), choix = new Set(['sales', 'juridique']); let type = 'startup', exemple = true; const E = {};
  POLES.forEach(([id, nom], i) => { const b = document.createElement('button'); b.innerHTML = `${ico(id)}${nom}<i>${`<svg viewBox="0 0 10 10"><use href="#i-plus"/></svg>`}</i>`; b.onclick = () => { exemple = false; choix.has(id) ? choix.delete(id) : choix.add(id); maj(); }; cote.append(b); const n = document.createElement('div'); n.className = 'pers'; n.style.setProperty('--k', i); n.style.setProperty('--dy', i % 2 ? '-10px' : '-5px'); n.innerHTML = `<i></i><span>${nom}<small>Avec vous</small></span>`; plan.append(n); const f = document.createElementNS('http://www.w3.org/2000/svg', 'path'); f.setAttribute('pathLength', 1); fils.append(f); E[id] = {b, n, f}; const l = document.createElement('li'); l.innerHTML = `<a href="#poles">${nom}</a>`; l.firstChild.onclick = () => choisirMetier(i); $('[data-pied]').append(l); });
  $$('[data-type]').forEach(b => b.onclick = () => { type = b.dataset.type; $$('[data-type]').forEach(x => x.setAttribute('aria-pressed', x === b)); maj(); });
  const liste = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a.at(-1); let texte = '';
  const maj = () => { const on = POLES.filter(p => choix.has(p[0])), W = plan.clientWidth, H = plan.clientHeight, larg = E.sales.n.offsetWidth, vx = W / 2, vy = 52 + (H - 52) * .15; $('.vous').style.transform = `translate(${vx}px,${vy}px)`;
    const cols = on.length > 4 && W > 3 * (larg + 12) + 16 ? 3 : Math.min(2, on.length) || 1, rangs = Math.ceil(on.length / cols); POLES.forEach(([id]) => { const {b, n, f} = E[id], i = on.findIndex(p => p[0] === id), v = i >= 0; b.setAttribute('aria-pressed', v); n.classList.toggle('on', v); f.classList.toggle('on', v); if (!v) return; const l = Math.floor(i / cols), nl = Math.min(cols, on.length - l * cols), x = W / 2 + ((i % cols) - (nl - 1) / 2) * Math.min(larg + 34, (W - larg - 16) / Math.max(1, cols - 1)), y = 52 + (H - 52) * (rangs === 1 ? .56 : rangs === 2 ? .45 + l * .34 : .38 + l * .245); n.style.transform = `translate(${x}px,${y}px)`; const h0 = vy + 26, pasX = Math.min(larg + 34, (W - larg - 16) / Math.max(1, cols - 1)), gx = !l || cols < 3 ? vx : vx + (x > vx + 1 ? .5 : -.5) * pasX, h1 = l ? h0 + 26 : h0, h2 = l ? y - 58 : h0, hm = l ? y - 44 : (h0 + y) / 2; f.setAttribute('d', `M${vx} ${h0}C${vx} ${(h0 + h1) / 2 + (l ? 6 : 0)} ${gx} ${(h0 + h1) / 2 - (l ? 6 : 0)} ${gx} ${h1}L${gx} ${h2}C${gx} ${hm} ${x} ${hm} ${x} ${y - 28}`); });
    $('.vide-plan').style.opacity = on.length ? 0 : 1; $('[data-fil]').textContent = 'Votre ' + type; const ou = type === 'startup' ? 'notre startup' : 'notre agence', po = liste(on.map(p => p[2]));
    $('[data-lettre]').innerHTML = on.length ? `Bonjour, il nous manque ${on.length > 1 ? 'du monde' : 'quelqu’un'} <b>${po}</b> dans <b>${ou}</b>. On en parle ?` : `Bonjour, il nous manque quelqu’un dans <b>${ou}</b>. On en parle ?`; texte = $('[data-lettre]').textContent; auMetier(); };
  maj(); new ResizeObserver(maj).observe(plan); const env = $('[data-envoi]'), avis = $('.avis'), dire = t => { avis.textContent = t; avis.classList.add('on'); clearTimeout(mi); mi = setTimeout(() => avis.classList.remove('on'), 2200); }, aj = $('[data-ajoute]'); if (EMAIL) $('span', env).textContent = 'Envoyer ma demande'; let mi;
  auMetier = () => { const la = !exemple && choix.has(POLES[metier][0]); aj.classList.toggle('mis', la); aj.setAttribute('aria-pressed', la); $('span', aj).textContent = la ? 'Dans mon équipe' : 'Ajouter à mon équipe'; }; auMetier();
  aj.onclick = () => { const [id, nom] = POLES[metier]; choisirMetier(metier); if (exemple) { choix.clear(); exemple = false; } const la = choix.has(id); la ? choix.delete(id) : choix.add(id); maj(); dire(la ? nom + ' retiré de votre demande' : nom + ' ajouté à votre demande'); };
  env.onclick = async () => { if (EMAIL) { location.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Demande de renfort')}&body=${encodeURIComponent(texte)}`; return; } let ok = true; try { await navigator.clipboard.writeText(texte); } catch { const a = document.createElement('textarea'); a.value = texte; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); } dire(ok ? 'Message copié' : 'Sélectionnez le message pour le copier'); }; }

/* ---------- l'équipe qui marche sur la dune ---------- */
{ const c = $('.dunes canvas'), g = c.getContext('2d'), im = new Image(); let Y = null, t0 = 0; donnees('img/crete.json').then(j => Y = j.y); im.src = 'img/marche.webp'; const PAS = [[1.21, 36], [1.46, 36], [1.44, 32], [1.63, 37], [1.21, 36], [1.46, 36]], V = 1.12;
  const yy = u => { const p = cl(u) * (Y.length - 1), i = Math.min(Y.length - 2, Math.floor(p)); return Y[i] + (Y[i + 1] - Y[i]) * (p - i); };
  const E = [[0, 0], [1.25, 1], [2.9, 2], [4.0, 3], [5.6, 5]]; toiles.push({c, f: t => { if (!Y || !im.complete || !im.naturalWidth) return; const d = taille(c, 2), w = c.width, h = c.height; t0 ||= t; t -= t0; g.clearRect(0, 0, w, h); const vis = Math.min(w, innerWidth * d), g0 = (w - vis) / 2, ht = Math.max(w * .046, 50 * d), m = ht / 1.8, tour = vis / m + 12; 
    for (const [dec, k] of E) { const pos = calme ? tour * .5 - dec : ((t * V + tour * .32 - dec) % tour + tour) % tour, x = g0 + vis + 3 * m - pos * m, u = x / w; if (u < -.05 || u > 1.05) continue; const y = yy(u) * h + ht * .035, [L] = PAS[k], ph = calme ? .2 : (t * V / L + k * .37) % 1, j = Math.floor(ph * 24) % 24, sw = m * 1.2, sh = m * 2;
      g.save(); g.translate(x, y); g.transform(1, .02, -1.5, -.62, 0, 0); g.globalAlpha = .34; g.drawImage(im, j * 120, k * 200, 120, 200, -sw / 2, -sh * .985, sw, sh); g.restore(); g.drawImage(im, j * 120, k * 200, 120, 200, x - sw / 2, y - sh * .985, sw, sh); } }}); }

/* ---------- toile du pied (grain de papier) ---------- */
{ const c = $('[data-toile]'), g = c.getContext('2d'); c.width = c.height = 256; const d = g.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const x = i % 256, y = i >> 8, v = 128 + (Math.sin(x * 1.57) + Math.sin(y * 1.57)) * 15 + (Math.random() - .5) * 74; d.data.set([v, v, v, 255], i * 4); } g.putImageData(d, 0, 0); const u = c.toDataURL('image/png'); const e = document.createElement('div'); e.className = 'toile'; e.style.background = `url(${u}) 0 0/170px`; c.replaceWith(e); }

/* ---------- boucle commune ---------- */
let tourne = false, avant = 0; function boucle() { if (tourne) return; tourne = true; avant = performance.now(); requestAnimationFrame(pasT); } const pasT = n => { const dt = Math.min(.05, Math.max(0, (n - avant) / 1000)); avant = n; let on = false; for (const t of toiles) if (t.on) { on = true; t.f(calme ? 0 : n / 1000, dt); } if (on) requestAnimationFrame(pasT); else tourne = false; };
toiles.forEach(t => tio.observe(t.c));
