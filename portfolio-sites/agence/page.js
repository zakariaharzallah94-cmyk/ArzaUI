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
let cotes = {}; const mesure = () => { cotes = {vh: innerHeight, plo: plo.offsetHeight, scene: $('.scene').offsetHeight, poles: $('#poles').getBoundingClientRect().top + scrollY, ph: $('#poles').offsetHeight}; };
mesure(); new ResizeObserver(mesure).observe(document.body); addEventListener('resize', mesure);
const DIR = [[-.62, -.34], [.52, .40], [-.40, .46], [.60, -.30], [-.56, .16], [.36, -.50]];
T.apres = p => {
  const o = 1 - ss(.012, .075, p); acc.style.opacity = o; acc.style.visibility = o < .01 ? 'hidden' : ''; acc.style.transform = `translateY(${-p * 420}px)`;
  const L = innerWidth, H = cotes.scene; mots.forEach((m, i) => { const a = (p - .36 - i * .068) / .22; if (a <= 0 || a >= 1) { if (m.style.opacity !== '0') m.style.opacity = 0; return; } const e = .20 / (1.04 - a * .92), k = Math.min(1, L / 900 + .45); m.style.opacity = ss(0, .22, a) * (1 - ss(.74, .96, a)); m.style.transform = `translate(-50%,-50%) translate(${DIR[i][0] * (e + .22) * L * .62}px,${DIR[i][1] * (e + .22) * H * .72}px) scale(${e * k})`; }); };
let dy = 0;
const defile = () => { const y = scrollY, fin = cotes.plo - cotes.scene - cotes.vh * .10; T.cible.p = calme ? 0 : cl(y / fin); T.actif = y < cotes.plo; const pas = y - dy;
  tete.classList.toggle('clair', y > fin * .93 && !(y > cotes.poles - 40 && y < cotes.poles + cotes.ph - 70)); if (Math.abs(pas) > 6) { tete.classList.toggle('cache', pas > 0 && y > cotes.vh * .5); dy = y; } };
if (T.ok) { addEventListener('scroll', defile, {passive: true}); defile(); } else { plo.style.height = '152svh'; }

/* ---------- apparitions ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); (e.target._vu || []).forEach(f => f()); } }), {threshold: .28, rootMargin: '0px 0px -6% 0px'});
const auVu = (e, f) => (e._vu ||= []).push(f);
{ const p = $('.pourquoi'); auVu(p, () => setTimeout(() => $('[data-compte]').textContent = '5 pôles sur 5', 2300)); }
{ const e = $('[data-frappe]'), t = e.dataset.frappe; if (calme) e.textContent = t; else auVu(e.closest('.carte'), () => { let i = 0; const k = () => { e.textContent = t.slice(0, ++i); if (i < t.length) setTimeout(k, 46 + Math.random() * 60); }; setTimeout(k, 500); }); }
{ const s = $('[data-jauge]'), N = 41, etat = $('[data-etat]'); let h = ''; for (let i = 0; i < N; i++) { const a = Math.PI * (1 - i / (N - 1)) , c = Math.cos(a), n = Math.sin(a); h += `<path d="M${120 + c * 98} ${116 - n * 98}L${120 + c * 112} ${116 - n * 112}" stroke="#084a7d" stroke-opacity=".22" stroke-width="3.400" stroke-linecap="round"/>`; } s.innerHTML = h + '<path d="M36 118a84 84 0 0 1 168 0Z" fill="#084a7d"/><g data-aig style="transform-origin:120px 116px"><path d="M120 24l5 13h-10z" fill="#07203c"/></g>'; const tr = $$('path[stroke]', s), ai = $('[data-aig]', s);
  const pose = v => { ai.style.transform = `rotate(${-90 + v * 180}deg)`; tr.forEach((t, i) => { const on = i / (N - 1) <= v; t.style.strokeOpacity = on ? 1 : .22; }); etat.textContent = v < .3 ? 'Arrivée' : v < .72 ? 'En route' : 'Autonome'; }; pose(calme ? .86 : .04);
  if (!calme) auVu(s.closest('.carte'), () => { const d = performance.now() + 350; const k = n => { const t = cl((n - d) / 2600); pose(.04 + .82 * (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)); if (t < 1) requestAnimationFrame(k); }; requestAnimationFrame(k); }); }
$$('[data-vu]').forEach(e => io.observe(e));

/* ---------- arcs de tirets ---------- */
const toiles = []; const tio = new IntersectionObserver(es => es.forEach(e => { const t = toiles.find(t => t.c === e.target); t.on = e.isIntersecting; if (t.on) boucle(); }), {rootMargin: '80px'});
const taille = (c, max = 2) => { const d = Math.min(devicePixelRatio || 1, max), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return d; };
$$('[data-arcs]').forEach(c => { const [ax, ay] = c.dataset.arcs.split(',').map(Number), g = c.getContext('2d'), R = []; for (let i = 0; i < 26; i++) { const r = .22 + i * .052 + (i * 7919 % 13) * .0016, n = 14 + (i * 31 % 9), l = []; let a = i * 1.7; for (let k = 0; k < n; k++) { const u = .02 + ((i * 97 + k * 53) % 29) / 29 * .055; l.push([a, a + u / r * .55]); a += u / r * .55 + .016 / r + (((i * 13 + k * 17) % 7) === 0 ? .5 : 0); } R.push({r, l, v: (.010 + (i * 37 % 11) * .0014) * (i % 2 ? 1 : .7), o: .25 + (i * 41 % 10) / 14}); }
  toiles.push({c, f: t => { const d = taille(c, 1.6), w = c.width, h = c.height, S = Math.max(w, h * 1.4); g.clearRect(0, 0, w, h); g.lineWidth = 3.4 * d; g.strokeStyle = '#7fd3e6'; for (const q of R) { g.globalAlpha = q.o * .62; g.beginPath(); for (const [a, b] of q.l) { const A = a + t * q.v; g.moveTo(ax * w + Math.cos(A) * q.r * S, ay * h + Math.sin(A) * q.r * S); g.arc(ax * w, ay * h, q.r * S, A, b + t * q.v); } g.stroke(); } }}); });

/* ---------- nuage de points des pôles ---------- */
{ const c = $('#nuage'), g = c.getContext('2d', {alpha: true}), lis = $$('.liste li'); let O = null, k = 0, ici = -1, sx = -1e4, sy = -1e4, sf = 0, sc = 0; const N = 3000, X = new Float32Array(N), Y = new Float32Array(N);
  const oct = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)); donnees('objets.json').then(j => O = Object.values(j).map(o => ({p: new Uint16Array(oct(o.p).buffer), t: oct(o.t)})));
  const vise = () => { const u = cl((scrollY - cotes.poles) / (cotes.ph - cotes.vh)) * 5.999, i = Math.floor(u), f = u - i; return i + (i < 5 ? ss(.62, 1, f) : 0); };
  const choisir = i => { if (i === ici) return; ici = i; lis.forEach((l, n) => { l.classList.toggle('ici', n === i); $('button', l).setAttribute('aria-current', n === i); }); };
  lis.forEach((l, i) => $('button', l).addEventListener('click', () => scrollTo({top: cotes.poles + (cotes.ph - cotes.vh) * (i + .3) / 6, behavior: calme ? 'auto' : 'smooth'})));
  const pt = e => { const r = c.getBoundingClientRect(); sx = e.clientX - r.left; sy = e.clientY - r.top; sc = 1; }; c.parentElement.addEventListener('pointermove', pt, {passive: true}); c.parentElement.addEventListener('pointerleave', () => sc = 0); c.parentElement.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') sc = 0; });
  choisir(0); toiles.push({c, f: (t, dt) => { const v = vise(); k += (v - k) * (1 - Math.exp(-dt * 9)); choisir(Math.round(v)); if (!O) return; const d = taille(c, 2), w = c.width, h = c.height, port = c.clientWidth < 761, S = port ? Math.min(w * 1.02, h * .56) : Math.min(w * .50, h * .86), cx = port ? w * .5 : w * .745, cy = port ? h * .455 : h * .53; sf += (sc - sf) * (1 - Math.exp(-dt * 5));
    const i = cl(Math.floor(k), 0, 4), f = k - i, A = O[i], B = O[i + 1], e0 = f, tour = Math.sin(e0 * Math.PI); g.clearRect(0, 0, w, h); const clair = new Path2D(), fonce = new Path2D(), r0 = S / 640; const mx = sx * d, my = sy * d, ray = S * .17;
    for (let n = 0; n < N; n++) { const q = (n * 7919 % 997) / 997, u = cl(e0 * 1.5 - q * .5), e = u * u * (3 - 2 * u); let x = (A.p[2 * n] * (1 - e) + B.p[2 * n] * e) / 51000 - .5, y = (A.p[2 * n + 1] * (1 - e) + B.p[2 * n + 1] * e) / 51000 - .5; const m = Math.sin(u * Math.PI); if (m > .001) { const an = m * (1.5 + q * 1.3), s = Math.sin(an), co = Math.cos(an), z = 1 + m * (.25 + q * .55), xx = (x * co - y * s) * z; y = (x * s + y * co) * z * (1 - .38 * m); x = xx; }
      const b = Math.sin(t * .9 + q * 40 + x * 5) * .0016; let px = cx + (x + b) * S, py = cy + (y + b * .7) * S; if (sf > .01) { const dx = px - mx, dy = py - my, l = Math.hypot(dx, dy); if (l < ray) { const p = (1 - l / ray) ** 2 * ray * .5 * sf; px += dx / (l + 1) * p; py += dy / (l + 1) * p; } }
      const to = (A.t[n] * (1 - e) + B.t[n] * e) / 255, r = (.95 + 1.75 * to) * r0 * (port ? 1.12 : 1), P = to > .36 ? clair : fonce; P.moveTo(px + r, py); P.arc(px, py, r, 0, 6.2832); }
    g.fillStyle = '#5cb9d3'; g.fill(fonce); g.fillStyle = '#f2fbfd'; g.fill(clair); }}); }

/* ---------- situations ---------- */
{ const Q = [['On a des clients intéressés. Personne n’a le temps de les rappeler.', 0], ['On signe des contrats qu’aucun de nous ne sait vraiment relire.', 1], ['On fait dix choses à la fois. On ne sait plus laquelle compte.', 2], ['Notre produit est bon. Personne ne le sait.', 3], ['Je découvre notre trésorerie en ouvrant l’appli de la banque.', 4], ['Si je prends une semaine, tout s’arrête.', 5]];
  const carte = ([q, p]) => `<div class="mot"><q>${q}</q><div>${ico(POLES[p][0])}<span>Pôle ${POLES[p][1].toLowerCase()}</span></div></div><div class="hach"></div>`; $('[data-rangs]').innerHTML = [[0, 1, 2], [3, 4, 5]].map(o => { const h = o.map(i => carte(Q[i])).join(''); return `<div class="rang">${h}<div style="display:contents" aria-hidden="true">${h}${h}${h}</div></div>`; }).join(''); }

/* ---------- composer son équipe ---------- */
{ const cote = $('.cote'), plan = $('.plan'), fils = $('svg.fils'), choix = new Set(['sales', 'juridique']); let type = 'startup'; const E = {};
  POLES.forEach(([id, nom], i) => { const b = document.createElement('button'); b.innerHTML = `${ico(id)}${nom}<i>${`<svg viewBox="0 0 10 10"><use href="#i-plus"/></svg>`}</i>`; b.onclick = () => { choix.has(id) ? choix.delete(id) : choix.add(id); maj(); }; cote.append(b); const n = document.createElement('div'); n.className = 'pers'; n.style.setProperty('--k', i); n.style.setProperty('--dy', i % 2 ? '-10px' : '-5px'); n.innerHTML = `<i></i><span>${nom}<small>Dédié à l’équipe</small></span>`; plan.append(n); const f = document.createElementNS('http://www.w3.org/2000/svg', 'path'); f.setAttribute('pathLength', 1); fils.append(f); E[id] = {b, n, f}; const l = document.createElement('li'); l.innerHTML = `<a href="#poles">${nom}</a>`; l.firstChild.onclick = e => { e.preventDefault(); $$('.liste button')[i].click(); }; $('[data-pied]').append(l); });
  $$('[data-type]').forEach(b => b.onclick = () => { type = b.dataset.type; $$('[data-type]').forEach(x => x.setAttribute('aria-pressed', x === b)); maj(); });
  const liste = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a.at(-1); let texte = '';
  const maj = () => { const on = POLES.filter(p => choix.has(p[0])), W = plan.clientWidth, H = plan.clientHeight, larg = E.sales.n.offsetWidth, vx = W / 2, vy = 52 + (H - 52) * .15; $('.vous').style.transform = `translate(${vx}px,${vy}px)`;
    const cols = Math.max(1, Math.min(on.length > 4 ? 3 : 2, Math.floor((W - 16) / (larg + 12)))), rangs = Math.ceil(on.length / cols); POLES.forEach(([id]) => { const {b, n, f} = E[id], i = on.findIndex(p => p[0] === id), v = i >= 0; b.setAttribute('aria-pressed', v); n.classList.toggle('on', v); f.classList.toggle('on', v); if (!v) return; const l = Math.floor(i / cols), nl = Math.min(cols, on.length - l * cols), x = W / 2 + ((i % cols) - (nl - 1) / 2) * Math.min(larg + 34, (W - larg - 16) / Math.max(1, cols - 1)), y = 52 + (H - 52) * (rangs === 1 ? .56 : rangs === 2 ? .45 + l * .34 : .38 + l * .245); n.style.transform = `translate(${x}px,${y}px)`; f.style.d = ''; f.setAttribute('d', `M${vx} ${vy + 26}C${vx} ${(vy + y) / 2 + 10} ${x} ${(vy + y) / 2 - 10} ${x} ${y - 30}`); });
    $('.vide-plan').style.opacity = on.length ? 0 : 1; $('[data-fil]').textContent = 'Votre ' + type; const ou = type === 'startup' ? 'notre startup' : 'notre agence', po = liste(on.map(p => p[2]));
    $('[data-lettre]').innerHTML = on.length ? `Bonjour, nous cherchons un renfort <b>${po}</b> pour <b>${ou}</b>. Quand pouvons-nous en parler ?` : `Bonjour, nous cherchons un renfort pour <b>${ou}</b>. Quand pouvons-nous en parler ?`; texte = $('[data-lettre]').textContent; };
  maj(); new ResizeObserver(maj).observe(plan); const env = $('[data-envoi]'), avis = $('.avis'); if (EMAIL) $('span', env).textContent = 'Envoyer ma demande'; let mi;
  env.onclick = async () => { if (EMAIL) { location.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Demande de renfort')}&body=${encodeURIComponent(texte)}`; return; } let ok = true; try { await navigator.clipboard.writeText(texte); } catch { const a = document.createElement('textarea'); a.value = texte; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); } avis.textContent = ok ? 'Message copié' : 'Sélectionnez le message pour le copier'; avis.classList.add('on'); clearTimeout(mi); mi = setTimeout(() => avis.classList.remove('on'), 2200); }; }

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
