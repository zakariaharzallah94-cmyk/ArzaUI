const $ = s => document.querySelector(s), CONTACT = { mail: '' };
const CAR = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789ÀÂÇÈÉÊËÎÏÔÙÛÜŒàâçèéêëîïôöùûüœ&'’-.,+/!?@()°*:", NC = 12, NL = 9, CW = .112, CH = .118, REF = .086;
const AV = [.508,.477,.47,.48,.441,.427,.473,.483,.235,.462,.505,.437,.558,.522,.479,.474,.467,.481,.454,.485,.48,.506,.707,.49,.492,.419,.457,.453,.445,.453,.446,.305,.451,.455,.223,.223,.465,.219,.685,.455,.452,.456,.456,.336,.426,.299,.455,.456,.635,.462,.442,.377,.456,.294,.451,.446,.508,.45,.451,.422,.446,.446,.508,.508,.47,.441,.441,.441,.441,.235,.235,.479,.48,.48,.48,.693,.457,.457,.445,.446,.446,.446,.446,.197,.197,.452,.452,.455,.455,.455,.703,.624,.188,.211,.337,.235,.223,.437,.444,.289,.462,.76,.343,.343,.359,.362,.298];
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches, nom = $('#nom'), ville = $('#ville'), choix = $('#metier'), libre = $('#libre'), boite = $('#lettres'), barre = $('#barre');
const etat = { metier: 'couvreur', style: 1 };
const net = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const maj = s => s && s[0].toUpperCase() + s.slice(1);

/* ---------- les bruits de l'atelier */
let ac, son, parle = true, dernier = 0, tour = 0;
async function reveille() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || webkitAudioContext)(); son = await ac.decodeAudioData(await (await fetch('img/bruits.mp3')).arrayBuffer()); } catch { son = null; }
}
function bruit(debut, duree, force = .7, vitesse = 1) {
  if (!parle || !son || ac.state !== 'running') return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = son; s.playbackRate.value = vitesse; g.gain.value = force; s.connect(g).connect(ac.destination); s.start(0, debut, duree);
}
addEventListener('pointerdown', reveille, { passive: true }); addEventListener('keydown', reveille);
$('#son').onclick = e => { parle = !parle; e.currentTarget.setAttribute('aria-pressed', parle); };

/* ---------- les lettres clouées */
let posees = [];   // une entrée par caractère : { c, el }
const av = c => c === ' ' ? .2 : AV[CAR.indexOf(c)] ?? .45;
function range(texte) {   // une ligne, ou deux si le nom est long
  const L = .305, H = .070, larg = t => [...t].reduce((s, c) => s + av(c), 0);
  let lignes = [texte], T = Math.min(REF, L / Math.max(larg(texte), .1));
  if (T < .043 && /[ -]/.test(texte.trim())) {
    let mieux = Infinity;
    for (let i = 1; i < texte.length; i++) { if (!/[ -]/.test(texte[i - 1])) continue; const a = texte.slice(0, i), b = texte.slice(i), m = Math.max(larg(a), larg(b)); if (m < mieux) { mieux = m; lignes = [a, b]; } }
    T = Math.min(.0365, L / mieux);
  }
  const P = [], pas = T * .88; lignes.forEach((l, k) => { let x = -larg(l.trimEnd()) * T / 2; const y = (k - (lignes.length - 1) / 2) * pas; for (const c of l) { P.push([x + av(c) * T / 2, y]); x += av(c) * T; } });
  return { P, T };
}
const pct = (x, y) => [50 + x / .352 * 100, 50 + y / .078 * 100];
function dessine(texte) {
  const { P, T } = range(texte), K = T / REF, W = CW * K / .352 * 100, H = CH * K / .078 * 100;
  posees.forEach((p, i) => { const [x, y] = pct(...P[i]); if (p.el) Object.assign(p.el.style, { fontSize: T * 1.02 / .40 * 100 + 'cqw', left: x - W / 2 + '%', top: y - H / 2 + '%', width: W + '%', height: H + '%' }); });
  const f = P.length ? P.at(-1) : [0, 0], bout = P.length ? f[0] + av([...texte].at(-1)) * T / 2 + .004 : 0, [cx, cy] = pct(bout, f[1]);
  Object.assign($('#curseur').style, { left: 4 + cx * .88 + '%', top: 15.4 + (cy - T * .42 / .078 * 100) * .6 + '%', height: T * .84 / .078 * 60 + '%' });
  return P;
}
function glyphe(c) {
  const i = CAR.indexOf(c), s = document.createElement('span');
  if (i < 0) { s.className = 'brut'; s.textContent = c; return s; }
  const g = document.createElement('i'); g.style.cssText = `inset:0;background-size:${NC * 100}% ${NL * 100}%;background-position:${i % NC / (NC - 1) * 100}% ${Math.floor(i / NC) / (NL - 1) * 100}%`; s.append(g); return s;
}
function change() {
  const neuf = [...nom.value.replace(/\s+/g, ' ')], vieux = posees.map(p => p.c); let a = 0, b = 0;
  while (a < neuf.length && a < vieux.length && neuf[a] === vieux[a]) a++;
  while (b < neuf.length - a && b < vieux.length - a && neuf.at(-1 - b) === vieux.at(-1 - b)) b++;
  const otees = posees.slice(a, posees.length - b), mises = neuf.slice(a, neuf.length - b).map(c => ({ c, el: c === ' ' ? null : glyphe(c) }));
  posees = [...posees.slice(0, a), ...mises, ...posees.slice(posees.length - b)];
  otees.forEach((p, i) => p.el && tombe(p.el, i)); mises.forEach(p => p.el && boite.append(p.el));
  const P = dessine(neuf.join('')); barre.classList.toggle('vide', !neuf.length);
  mises.forEach((p, i) => p.el && cloue(p.el, P[a + i], i));
  montre();
}
function tombe(el, i) {
  if (!i) bruit(3, .7, .35);
  if (calme) return el.remove();
  el.animate([{ transform: 'none' }, { transform: `translate(${Math.random() * 30 - 15}px,8px) rotate(${Math.random() * 30 - 15}deg)`, offset: .12, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${Math.random() * 60 - 30}px,110vh) rotate(${Math.random() * 300 - 150}deg)` }], { duration: 820 + 40 * i }).onfinish = () => el.remove();
}
function cloue(el, [x, y], i) {
  const t = 62 + Math.min(i, 14) * 70, sourd = performance.now() - dernier < 55; dernier = performance.now();
  if (!sourd) setTimeout(() => bruit(.5 * (tour++ % 6), .46, .8, .94 + Math.random() * .12), Math.max(0, t - 12));
  if (calme) return;
  el.animate([{ opacity: 0, transform: 'scale(1.5) rotate(-6deg)' }, { opacity: 1, transform: 'scale(1.08) rotate(-1deg)', offset: .5 }, { opacity: 1, transform: 'scale(.96)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 170, delay: t - 60, fill: 'backwards', easing: 'ease-in' });
  if (i > 14) return;
  const [px, py] = pct(x, y), m = $('#marteau'); m.style.left = `calc(${4 + px * .88}% - ${MX * MW}cqw)`; m.style.top = `calc(${15.4 + py * .6}% - ${MY * MW * MR}cqw)`;
  m.style.transformOrigin = `${MX * 100 + 60}% ${MY * 100 + 90}%`;
  m.animate([{ opacity: 0, transform: 'rotate(24deg) scale(1.12)' }, { opacity: 1, transform: 'rotate(17deg) scale(1.09)', offset: .16 }, { opacity: 1, transform: 'none', offset: .3 }, { opacity: 1, transform: 'rotate(2deg)', offset: .42 }, { opacity: 0, transform: 'rotate(20deg) scale(1.1)' }], { duration: 300, delay: t - 90 > 0 ? t - 90 : 0 });
  barre.animate([{ transform: 'none' }, { transform: 'translateY(2px)' }, { transform: 'translateY(-1px)' }, { transform: 'none' }], { duration: 130, delay: t });
  for (let k = 0; k < 4; k++) { const e = document.createElement('b'); e.className = 'eclat'; e.style.cssText = `left:${4 + px * .88}%;top:${15.4 + py * .6}%`; barre.append(e); const A = Math.random() * 6.28, d = 26 + Math.random() * 44; e.animate([{ opacity: 1, transform: 'none' }, { opacity: 1, transform: `translate(${Math.cos(A) * d}px,${Math.sin(A) * d - 14}px) rotate(200deg)`, offset: .4 }, { opacity: 0, transform: `translate(${Math.cos(A) * d * 1.5}px,${Math.sin(A) * d + 70}px) rotate(500deg)` }], { duration: 520, delay: t, fill: 'both' }).onfinish = () => e.remove(); }
}
const MX = .12, MY = .09, MR = 799 / 583, MW = 70;   // la frappe du marteau dans son image, son rapport hauteur / largeur, sa taille

/* ---------- le site fabriqué */
const qui = () => maj(nom.value.trim().replace(/\s+/g, ' ')) || 'Ta boîte', ou = () => maj(ville.value.trim()), metier = () => etat.metier === 'autre' ? maj(libre.value.trim()) : METIERS[etat.metier].n;
function site(large, haut) {
  const m = METIERS[etat.metier], n = net(qui()), v = net(ou()), a = v ? ` à ${v}` : '', M = net(metier()), sp = etat.metier === 'autre', [c1, c2, c3, c4] = m.c, h = sp ? 'Poussez la porte.' : m.t, ph = i => `photos/${etat.metier}-${i}.webp`, k = etat.style;
  const nav = `<div class="nav"><b>${k === 3 ? M || n : n}</b><nav><button type="button" data-va=".serv">Ce qu’on fait</button><button type="button" data-va=".phs">En photos</button><button type="button" data-va=".fin">Contact</button></nav><button type="button" class="men" aria-label="Menu" aria-expanded="false"><svg width="28" height="28" viewBox="0 0 28 28" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M3 9h22M3 19h22"/></svg></button></div>`;
  const dit = `<div class="dit"><h2>${h}</h2><p>${(M || n) + (a || ' près de chez vous')}</p><div class="bts"><button type="button" class="bt" data-va=".fin" data-dit="Sur ton vrai site, la demande arrive chez toi par e-mail.">${m.b}</button><button type="button" class="bt b2" data-va=".fin" data-dit="Sur ton vrai site, ce bouton fait sonner ton téléphone.">Appeler</button></div></div>`, img = sp ? `<svg class="devanture" aria-hidden="true"><defs><linearGradient id="em" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6df"/><stop offset=".55" stop-color="#f0dcae"/><stop offset="1" stop-color="#b8976a"/></linearGradient></defs><image href="${ph(1)}" width="1000" height="1778"/><text x="516" y="727" text-anchor="middle">${n}</text></svg>` : `<img src="${ph(1)}" alt="">`;
  return `<article class="site s${k}" lang="fr" style="--a:${c1};--o:${c2};--p:${c3};--e:${k === 3 ? c2 : c4};--x:${m.x};--h1:${haut}px;--h2:${haut}px"><div class="hero">${k === 1 ? img + nav + dit : k === 2 ? nav + dit + img : nav + `<div class="nom" data-large="${large}">${n}</div>` + img + dit}</div>` +
    `<ul class="serv">${m.s.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ul><div class="phs"><img src="${ph(2)}" alt="" loading="lazy"><img src="${ph(3)}" alt="" loading="lazy"></div>` +
    `<div class="fin"><span class="geant">${n}</span><div class="infos"><span>${M ? M + a : v || n}</span><span>Ici : ton numéro, ton adresse, tes horaires.</span></div><p class="dit-le" role="status"></p><small>Un essai fabriqué sur la page d’ARZA Studio. Photos d’exemple.</small></div></article>`;
}
const etire = (el, L, max) => { el.style.fontSize = '100px'; el.style.fontSize = Math.min(max, 100 * L / Math.max(1, el.offsetWidth)) + 'px'; };
function enseigne(g) {   // cadre la devanture sur son enseigne et y met le nom à la bonne taille
  const w = g.clientWidth, h = g.clientHeight, W = 1000, H = 1778, e = Math.max(w / W, h / H), vw = w / e, vh = h / e, t = g.querySelector('text'); if (!w) return;
  g.setAttribute('viewBox', `${(W - vw) / 2} ${Math.max(0, Math.min(H - vh, 690 - .40 * vh))} ${vw} ${vh}`); t.style.fontSize = '100px'; t.style.fontSize = Math.min(84, 100 * 560 / Math.max(1, t.getComputedTextLength())) + 'px'; t.setAttribute('y', 698 + parseFloat(t.style.fontSize) * .35);
}
function remplit(vue, large) {
  if (!vue.clientWidth) return; const plein = !!vue.closest('#entier'), L = plein ? vue.clientWidth : large, e = vue.clientWidth / L, H = Math.round(vue.clientHeight / e);
  let b = vue.querySelector(':scope>.boite'); if (!b) { b = document.createElement('div'); b.className = 'boite'; vue.append(b); }
  b.style.cssText = `width:${L}px;transform:scale(${e})`; b.innerHTML = site(L, H); b.inert = !plein;
  const bord = L >= 900 ? 48 : 20; b.querySelectorAll('.devanture').forEach(enseigne); b.querySelectorAll('.nom').forEach(x => etire(x, L - bord * 2 + 4, H * .42)); b.querySelectorAll('.geant').forEach(x => etire(x, L - bord * 2, L * .24));
}
const cotes = () => innerWidth >= 900 && innerHeight >= 560 ? [['#ecran', 1280], ['#tel', 390]] : [['#ecran', 390]];
const peint = () => { cotes().forEach(([q, l]) => remplit($(q + ' .vue'), l)); if ($('#entier').open) remplit($('#entier .vue')); $('#adresse').textContent = 'www.' + (qui().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, 'et').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ta-boite') + '.fr'; };
let monte = false;
function montre() {
  const y = !!nom.value.trim(), p = $('#planche');
  if (y && !monte) {
    monte = true; ['#ecran', '#tel'].forEach(q => $(q).hidden = false); peint(); bruit(4, 1.1, .8); setTimeout(() => bruit(6, .8, .75), calme ? 0 : 520);
    if (calme) p.style.display = 'none';
    else {
      p.animate([{ transform: 'rotate(1.6deg)' }, { transform: 'rotate(13deg)', offset: .24, easing: 'ease-in' }, { transform: 'translate(30px,115vh) rotate(38deg)' }], { duration: 900, fill: 'forwards' }).onfinish = e => { e.target.cancel(); if (monte) p.style.display = 'none'; };
      ['#ecran', '#tel'].forEach((q, i) => $(q).animate([{ opacity: 0, transform: 'translateY(-46px) rotate(-1.4deg)' }, { opacity: 1, transform: 'translateY(0) rotate(.4deg)', offset: .55, easing: 'ease-out' }, { transform: 'translateY(-5px)', offset: .75, easing: 'ease-in' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 330 + 130 * i, fill: 'backwards', easing: 'ease-in' }));
    }
  } else if (!y && monte) {
    monte = false; ['#ecran', '#tel'].forEach(q => $(q).hidden = true); p.style.display = ''; p.getAnimations().forEach(a => a.cancel());
    if (!calme) p.animate([{ transform: 'translateY(-40px) rotate(-3deg)', opacity: 0 }, { transform: 'rotate(1.6deg)', opacity: 1 }], { duration: 260, easing: 'ease-in' });
  } else if (y) peint();
}
const serre = q => q.style.setProperty('--k', Math.min(1, 13.5 / Math.max(1, q.value.length)));
nom.addEventListener('input', change); [ville, libre].forEach(q => q.addEventListener('input', () => serre(q))); [ville, libre].forEach(q => q.addEventListener('input', () => monte && peint()));
choix.innerHTML = Object.entries(METIERS).map(([k, m]) => `<option value="${k}">${m.n}</option>`).join('');
choix.onchange = () => { etat.metier = choix.value; $('#mt').textContent = METIERS[etat.metier].n; const a = etat.metier === 'autre'; $('#autre').hidden = !a; bruit(7, .6, .55); if (a) libre.focus(); monte && rabote(peint); };

/* ---------- le rabot découvre l'autre style */
let occupe = false;
function rabote(fait) {
  const V = cotes().map(([q]) => $(q + ' .vue')), r = $('#rabot'), s = $('#scene'); if (calme || occupe) return fait();
  occupe = true; const vieux = V.map(v => { const c = v.firstElementChild.cloneNode(true); return c; }); V.forEach(v => { v.replaceChildren(); }); fait(); V.forEach((v, i) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;z-index:3;overflow:hidden'; d.append(vieux[i]); v.append(d); vieux[i] = d; });
  const D = 620, e = $('#ecran').getBoundingClientRect(), S = s.getBoundingClientRect(); r.hidden = false; $('#pose').style.visibility = 'hidden'; const w = r.offsetWidth, h = r.offsetHeight || w * .55;
  bruit(8, .62, .9); r.style.top = e.top - S.top + e.height * .5 - h * .75 + 'px';
  const a = e.left - S.left - w * .9, b = e.right - S.left + w * .1;
  r.animate([{ left: a + 'px', transform: 'rotate(-2deg)' }, { left: b + 'px', transform: 'rotate(1deg)' }], { duration: D, easing: 'cubic-bezier(.45,.05,.5,1)' }).onfinish = () => { r.hidden = true; $('#pose').style.visibility = ''; };
  vieux.forEach(d => { d.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }], { duration: D, easing: 'cubic-bezier(.45,.05,.5,1)', fill: 'forwards' }).onfinish = () => { d.remove(); occupe = false; }; });
}
const autreStyle = () => { if (!monte) return nom.focus(); etat.style = etat.style % 3 + 1; };
$('#style').onclick = () => { if (!monte) return nom.focus(); if (occupe) return; autreStyle(); rabote(peint); };
$('#style2').onclick = () => { autreStyle(); bruit(7, .6, .5); peint(); $('#entier .vue').scrollTop = 0; };
const ouvre = () => { if (!monte) return nom.focus(); $('#entier').showModal(); $('#entier .vue').replaceChildren(); peint(); $('#entier .vue').scrollTop = 0; $('#entier .vue').focus({ preventScroll: true }); };
$('#entier .vue').addEventListener('click', e => {   // dans la page en grand, les boutons du site fabriqué marchent
  const q = e.target.closest('button'), v = e.currentTarget, nv = v.querySelector('.nav'); if (!q) return nv?.classList.remove('ouvre'); const m = v.querySelector('.men');
  if (q === m) { m.setAttribute('aria-expanded', nv.classList.toggle('ouvre')); return bruit(7, .4, .5); }
  nv.classList.remove('ouvre'); m.setAttribute('aria-expanded', false); const c = v.querySelector(q.dataset.va); if (!c) return; bruit(7, .4, .5); v.querySelector('.dit-le').textContent = q.dataset.dit || ''; v.scrollTo({ top: v.scrollTop + c.getBoundingClientRect().top - v.getBoundingClientRect().top, behavior: calme ? 'auto' : 'smooth' });
});
$('#grand').onclick = $('#ecran').onclick = $('#tel').onclick = ouvre;
$('#veux').onclick = () => {
  const s = ['pleine image', 'papier', 'enseigne'][etat.style - 1]; $('#message').textContent = monte ? `Bonjour, j’ai essayé mon site sur votre page.\n${qui()}${metier() ? ', ' + metier().toLowerCase() : ''}${ou() ? ' à ' + ou() : ''}.\nLe style qui me plaît : «\u00a0${s}\u00a0».\nOn en parle\u00a0?` : 'Bonjour, je voudrais un site pour ma boîte. On en parle\u00a0?';
  if (CONTACT.mail) { $('#mail').hidden = false; $('#mail').href = `mailto:${CONTACT.mail}?subject=${encodeURIComponent('Mon site : ' + qui())}&body=${encodeURIComponent($('#message').textContent)}`; $('#mail').target = '_blank'; }
  bruit(6, .8, .6); $('#demande').showModal();
};
$('#copie').onclick = async e => {
  const b = e.currentTarget, t = $('#message').textContent; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch { const s = getSelection(), r = document.createRange(); r.selectNodeContents($('#message')); s.removeAllRanges(); s.addRange(r); try { ok = document.execCommand('copy'); } catch {} }
  b.textContent = ok ? 'Copié' : 'Sélectionné, copie-le'; setTimeout(() => b.textContent = 'Copier ce message', 2200);
};
document.querySelectorAll('[data-ferme]').forEach(b => b.onclick = () => b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => e.target === d && d.close()));
[ville, libre, nom].forEach(q => { q.addEventListener('keydown', e => e.key === 'Enter' && q.blur()); q.addEventListener('change', () => { if (monte && innerWidth < 900) $('#scene').scrollIntoView({ behavior: calme ? 'auto' : 'smooth', block: 'start' }); }); });
let tr; addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(() => monte && peint(), 120); }); document.fonts.addEventListener('loadingdone', () => monte && peint()); ['800 40px "Barlow Condensed"', '400 40px "Young Serif"', '800 40px "Schibsted Grotesk"', '400 40px "Rammetto One"'].forEach(f => document.fonts.load(f));
barre.classList.add('vide'); dessine('');
