// Maquette de page d'accueil pour téléphone, remplie par les données d'une entreprise (?f=<id>).
// ?film=1 : tout est piloté par window.avance(t), pour filmer image par image.
const Q = new URLSearchParams(location.search), D = TOUT.find(d => d.id === Q.get('f')) || TOUT[0], FILM = Q.has('film'), $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const IMG = '/out/maquettes/img/', SC = '/out/maquettes/sc/', ph = n => `${IMG}${n}.jpg`, lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
document.body.className = `${D.peau} s-${D.scene.split(':')[0]}`; document.title = D.court; document.body.style.setProperty('--acc', D.acc); document.body.style.setProperty('--surAcc', lum(D.acc) > .27 ? '#16120f' : '#fff');
$('#bande').textContent = `Maquette pour ${D.court}, par ARZA Studio`;
const lie = t => t.replace(/(^|[\s’])([àÀ]) /g, '$1$2\u00a0').replace(/[\wÀ-ÿ’]+(?:-[\wÀ-ÿ’]+)+/g, m => `<span class="lie">${m}</span>`);
const volet = D.scene === 'volet', photo = D.scene.startsWith('photo:'), dos = volet ? `volet-${D.teinte}` : D.scene, ext = volet ? 'webp' : 'jpg';
const vue = `<div class="vue" style="background-image:url(${ph(D.fond)})"></div>`, marque = `<div class="marque"><b>${D.logo[0]}</b><span>${D.logo[1]}</span></div>`;

// ---- ouverture
const ouv = `<div class="ouv ${photo ? 'photo' : ''}">${photo ? `${D.peau === 'jardin' ? `<img class="fd avant" src="${ph(D.scene.slice(6))}">` : ''}<img class="fd vif" src="${ph(D.scene.slice(6))}">${D.peau === 'bois' ? '<i class="cote v"></i>' : '<i class="lame"></i>'}` : `${volet ? vue : ''}<canvas width="1080" height="1920"></canvas>`}<div class="txt">${marque}<h1>${lie(D.h1)}</h1><p class="sous">${lie(D.sous)}</p></div></div>`;

// ---- services
const T = { toit: 'Ce qu’on fait là-haut', fenetre: 'Ce qu’on pose chez vous', bois: 'Ce qui sort de l’atelier', jardin: 'Ce qu’on fait dehors' };
const titreServ = D.scene === 'ossature' ? 'Ce qu’on construit' : D.titreServ ? D.titreServ : D.scene === 'parquet' ? 'Ce qu’on fait chez vous' : T[D.peau];
const serv = { toit: () => `<div class="lignes">${D.serv.map((s, i) => `<button class="ligne ${i ? '' : 'o'}"><h3>${s[0]}</h3><p>${s[1]}</p><div class="ph"><img src="${ph(s[2])}"></div></button>`).join('')}</div>`,
  fenetre: () => `<div class="pavage">${D.serv.map((s, i) => `<div class="pave ${i === 0 || (D.serv.length % 2 === 0 && i === 3) ? 'g' : ''}"><img data-par src="${ph(s[2])}"><div><h3>${s[0]}</h3><p>${s[1]}</p></div></div>`).join('')}</div>`,
  bois: () => `<div class="planches">${D.serv.map(s => `<div class="planche"><div class="im"><img data-par src="${ph(s[2])}"></div><div class="t"><h3>${s[0]}</h3><p>${s[1]}</p></div></div>`).join('')}</div>` }; serv.jardin = serv.toit;

// ---- l'outil du métier
const fen = t => `<div class="nv" style="top:-${Math.round(569 * .335)}px;height:569px">${vue}<img src="${SC}volet-${t}/fin.webp" style="position:absolute;inset:0;width:320px;height:569px"></div>`;
const im = (u, pos = '50% 50%') => `<img class="nv" src="${u}" style="object-position:${pos}">`;
const TE = { blanc: ['Blanc', '#f1f0ec'], anthracite: ['Gris anthracite', '#3c4349'], noir: ['Noir', '#1b1b1d'], chene: ['Chêne', ph('chene')], rouge: ['Rouge basque', '#8d2320'], vert: ['Vert sapin', '#2f4a3c'] };
const teintes = [...new Set([D.teinte, 'blanc', 'anthracite', 'chene', 'noir'])].slice(0, 5), mats = D.mats || [];
const MA = { ardoise: 'Fine et longue à poser, elle tient des décennies.', tuile: 'Elle s’emboîte, et se remplace une par une.', zinc: 'Pour les toits peu pentus et les formes compliquées.' };
const note = t => `<p class="note"><i></i>${t}</p>`;
const O = {
  couleur: () => ({ t: 'Quelle couleur, chez vous ?', v: teintes.map(fen), dit: teintes.map(t => `<b>${TE[t][0]}</b>`), note: 'Teintes d’exemple : on mettra les vôtres.', boutons: `<div class="teintes">${teintes.map(t => `<button class="teinte" aria-label="${TE[t][0]}" style="background:${TE[t][1][0] === '#' ? TE[t][1] : `url(${TE[t][1]}) center/cover`}"></button>`).join('')}</div>` }),
  toit: () => ({ t: mats.length > 2 ? 'Ardoise, tuile ou zinc ?' : `${mats[0][0].toUpperCase() + mats[0].slice(1)} ou ${mats[1]} ?`, v: mats.map(m => im(`${SC}${m}/fin.jpg`, '50% 88%')), dit: mats.map(m => MA[m]), n: mats.map(m => m[0].toUpperCase() + m.slice(1)) }),
  etapes: () => ({ t: 'Votre maison, jour après jour', v: ['etape1', 'etape2', 'etape3', 'fin'].map(n => im(`${SC}ossature/${n}.jpg`, '50% 84%')), dit: ['On part d’une dalle bien droite.', 'Les montants se dressent, les murs prennent leur place.', 'Les fermes montent une à une.', 'La toiture est prête à être couverte.'], n: ['Dalle', 'Murs', 'Fermes', 'Toiture'] }),
  couches: () => ({ t: 'Ce qu’il y a sous vos pieds', v: ['etape1', 'etape2', 'etape3', 'fin'].map(n => im(`${SC}etanche/${n}.jpg`, '50% 78%')), dit: ['Le pare-vapeur bloque l’humidité du logement.', 'L’isolant garde la chaleur en hiver, le frais en été.', 'La membrane arrête la pluie, sans un trou.', 'On pose les dalles, et on sort la table.'], n: ['Vapeur', 'Isolant', 'Membrane', 'Dalles'] }),
  bois: () => ({ t: 'Chêne, érable ou noyer ?', v: ['chene', 'erable', 'noyer'].map(b => im(ph(b))), dit: ['Dur et stable, pour les parquets et les escaliers.', 'Clair, le grain fin, pour agrandir une pièce sombre.', 'Foncé et veiné, pour un meuble qu’on garde.'], n: ['Chêne', 'Érable', 'Noyer'], note: 'Essences d’exemple : on mettra les vôtres.' }),
  saisons: () => ({ t: 'Que faire au jardin en ce moment ?', v: ['jardin', 'jardin2', 'pelouse', 'pre'].map(b => im(ph(b))), dit: ['On élague les arbres et on prépare les massifs.', 'On remet la pelouse et les bordures en état.', 'On tond, on taille, on garde l’allure.', 'On plante : la terre est encore chaude.'], n: ['Hiver', 'Printemps', 'Été', 'Automne'] }),
  qui: () => ({ t: 'Vous êtes…', v: ['paris2', 'paris', 'salon'].map(b => im(ph(b), b === 'paris2' ? '50% 92%' : '50% 60%')), dit: ['Un seul numéro pour le toit, l’eau et le chauffage.', 'Une fuite, une colonne, une chaudière : on passe voir.', 'Salle d’eau, cuisine, radiateurs : on crée ou on rénove.'], n: ['Syndic', 'Copropriété', 'Particulier'] }) }[D.mod]();
const outil = `<section class="outil"><h2>${O.t}</h2><div class="scene">${O.v.join('')}</div>${O.boutons || `<div class="choix"><i class="trait"></i>${O.n.map(n => `<button>${n}</button>`).join('')}</div>`}<p class="dit"></p>${O.note ? note(O.note) : ''}</section>`;

// ---- la carte des vraies communes
const C = D.carte, mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const clair = mix(getComputedStyle(document.body).getPropertyValue('--fond').trim(), D.acc, D.peau === 'fenetre' || D.peau === 'bois' ? .13 : .16), R = Math.max(...C.n.map(n => n[5]), 12);
const zone = `<section class="zone"><h2>On se déplace ${D.ou}</h2><svg viewBox="0 0 360 330">${C.p.map(([d, k]) => `<path d="${d}" fill="${mix(D.acc, clair, Math.min(1, .12 + k / R * .78))}" data-k="${k}"/>`).join('')}${C.n.map(n => `<circle cx="${n[1]}" cy="${n[2]}" r="2.6" fill="var(--encre)"/><text x="${n[3]}" y="${n[4] + 4}">${n[0]}</text>`).join('')}<circle cx="${C.moi[0]}" cy="${C.moi[1]}" r="6.5" fill="var(--encre)" stroke="var(--fond)" stroke-width="2.5"/><text class="moi" x="${C.moi[2]}" y="${C.moi[3] + 5}">${C.nom}</text></svg>${note('La vraie zone, on la trace ensemble.')}</section>`;

// ---- chantiers, devis, pied
const POOL = { toit: ['tuiles', 'couvreur', 'lucarne', 'tuilepres', 'chassis2'], ossature: ['terrasse', 'maisonbois', 'maisonbois2', 'ossature', 'charpente'], etanche: ['maisonbois2', 'baie', 'terrasse'], zinc: ['paris2', 'baie2', 'paris'], fenetre: ['volets2', 'baie', 'porte', 'volets3', 'salon', 'baie2'], bois: ['parquet', 'escalier', 'cuisine', 'parquet2', 'maisonbois', 'baie2'], jardin: ['terrasse', 'jardin2', 'pelouse', 'jardin'] };
const pris = D.serv.map(s => s[2]), exemples = (POOL[D.scene] || POOL[D.peau]).filter(x => !pris.includes(x)).concat(pris).slice(0, 3), chant = `<section class="chant"><h2>Vos chantiers, ici</h2>${note('Vos photos, avec le nom de la commune.')}<div class="bandeau">${exemples.map(e => `<figure><img src="${ph(e)}"><figcaption>Photo d’exemple</figcaption></figure>`).join('')}</div></section>`;
const devis = `<section class="devis"><h2>Votre devis en trois questions</h2><h3>C’est pour quoi ?</h3><div class="rep q1">${(D.quoi || D.serv.slice(0, 4).map(s => s[0])).map(s => `<button>${s}</button>`).join('')}</div><h3>C’est pressé ?</h3><div class="rep q2"><button>Cette semaine</button><button>Dans les deux mois</button><button>Je me renseigne</button></div><h3>On vous rappelle à quel numéro ?</h3><div class="champ">Votre numéro</div><button class="bt un" id="envoi"><span>Être rappelé</span></button></section>`;
const pied = `<footer>${marque}${lie(D.adr)}<br><b>${D.tel}</b>${D.pour ? `<br>${D.pour}` : ''}<br><u>Mentions légales</u><p class="mq">Maquette préparée par ARZA Studio pour ${D.court}. Photos d’exemple : vos chantiers prendront leur place. Les textes sont à valider avec vous.</p></footer>`;
$('#page').innerHTML = ouv + `<section class="serv"><h2>${titreServ}</h2>${note('Photos d’exemple, en attendant les vôtres.')}${serv[D.peau]()}</section>` + outil + zone + chant + devis + pied;
$('#barre').innerHTML = `<button class="bt un"><span>Appeler</span><small>${D.tel}</small></button><button class="bt deux"><span>Un devis</span><small>en 3 questions</small></button>`;
$('#fin').innerHTML = `<p>Voilà votre page d’accueil.</p><p>Il manque vos photos.</p><small><i>Photos d’exemple, textes à valider avec vous.</i>Maquette préparée pour ${D.court}<b>ARZA Studio</b></small>`;

// ---- gestes
const nv = $$('.outil .nv'), bt = $$('.outil .choix button,.outil .teinte'), dit = $('.dit'); let actuel = -1, z = 1;
function choisir(i, direct) {
  if (i === actuel) return; actuel = i; bt.forEach((b, k) => b.classList.toggle('o', k === i)); dit.innerHTML = O.dit[i];
  const n = nv[i], monte = D.mod === 'etapes' || D.mod === 'couches'; n.style.zIndex = ++z; n.style.transition = 'none'; n.style.clipPath = direct ? 'inset(0)' : monte ? 'inset(0 0 100% 0)' : 'inset(0 100% 0 0)'; n.getBoundingClientRect(); n.style.transition = ''; n.style.clipPath = 'inset(0)';
  const t = $('.choix .trait'); if (t) { const b = bt[i]; if (direct) t.style.transition = 'none'; t.style.width = b.offsetWidth + 'px'; t.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop + b.offsetHeight - 5}px)`; t.getBoundingClientRect(); t.style.transition = ''; }
}
bt.forEach((b, i) => b.onclick = () => choisir(i));
$$('.ligne').forEach(l => l.onclick = () => { const o = l.classList.contains('o'); $$('.ligne').forEach(x => x.classList.remove('o')); l.classList.toggle('o', !o); });
$$('.rep').forEach(r => $$('button', r).forEach(b => b.onclick = () => { $$('button', r).forEach(x => x.classList.toggle('o', x === b)); }));
$('#envoi').onclick = e => { e.currentTarget.classList.add('on'); $('#envoi span').textContent = 'C’est noté, on vous rappelle'; };
$('.barre .deux').onclick = () => $('.devis').scrollIntoView({ behavior: FILM ? 'auto' : 'smooth' });
const chemins = $$('.zone path'), textes = $$('.zone text,.zone circle');
function carte(u) { chemins.forEach(p => { const k = p.dataset.k / R; p.style.opacity = Math.max(0, Math.min(1, (u * 1.5 - k) * 5)); }); textes.forEach((t, i) => t.style.opacity = Math.max(0, Math.min(1, (u * 1.6 - .25 - i * .035) * 6))); }
function parallaxe() { { const k = Math.min(1, Math.max(0, (innerHeight * .68 - $('.devis').getBoundingClientRect().top) / 130)); $('.barre').style.transform = `translateY(${k * k * (3 - 2 * k) * 84}px)`; } $$('[data-par]').forEach(i => { const r = i.parentElement.getBoundingClientRect(); i.style.transform = `translateY(${-10.5 * Math.min(1, Math.max(0, (664 - r.top) / 850))}%)`; }); const b = $('.bandeau').getBoundingClientRect(), u = Math.min(1, Math.max(0, (560 - b.top) / 620)); $$('.chant figure').forEach(f => f.style.transform = `translateX(${-250 * u * u * (3 - 2 * u)}px)`); }

// ---- l'ouverture, dessinée image par image
const bas = volet ? 27 : 0;   // le volet s'arrête à mi-fenêtre : plus bas, le mur s'éteint et le soleil sur le mur ressemble à un défaut
const cv = $('.ouv canvas'), cx = cv && cv.getContext('2d'), F = []; let fini;
const charge = u => new Promise((ok, non) => { const i = new Image; i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => non(new Error('image ' + u)); i.src = u; });
async function prepare() {
  await document.fonts.ready; await Promise.all(['800 20px SofiaC', '500 16px Sofia', '400 20px Young', '500 16px Hanken', '800 20px RHD', '500 16px RHT'].map(f => document.fonts.load(f)));
  { const h = $('.outil h2').offsetHeight; $('.outil .scene').style.height = (D.peau === 'fenetre' ? 358 : 372) - h + 'px'; } choisir(0, true); if (cv) { fini = await charge(`${SC}${dos}/fin.${ext}`); if (FILM) for (let n = 0; n < 48; n++) F[n] = await charge(`${SC}${dos}/${String(n).padStart(2, '0')}.${ext}`).catch(e => { if (!Q.has('brouillon')) throw e; return F[n - 1]; }); if (FILM && D.scene === 'ossature') voile(); dessine(99); }
  await Promise.all($$('img').map(i => i.complete ? i.decode().catch(() => { throw new Error('image ' + i.src); }) : charge(i.src))); parallaxe(); carte(1);
}
// la charpente : les pièces qui volent sortent de sous le texte, elles ne passent pas dessus
let ciel; function voile() {
  const toile = () => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; return c; }, m = toile(), x = m.getContext('2d'), deg = (c, x0, y0, x1, y1, a, b) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(a, '#000'); g.addColorStop(b, '#0000'); return g; };
  x.fillStyle = deg(x, 0, 0, 1080, 0, .59, .66); x.fillRect(0, 0, 1080, 1920); x.globalCompositeOperation = 'destination-in'; x.fillStyle = deg(x, 0, 0, 0, 1920, .452, .478); x.fillRect(0, 0, 1080, 1920);
  x.globalCompositeOperation = 'source-over'; x.fillStyle = deg(x, 0, 0, 0, 1920, .40, .435); x.fillRect(0, 0, 1080, 1920);
  ciel = toile(); const c = ciel.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(F[0], 0, 0, 1080, 1920); c.globalCompositeOperation = 'destination-in'; c.drawImage(m, 0, 0);
}
function dessine(v) { if (!cv) return; const n = Math.round(Math.max(0, Math.min(48, v))), net = FILM && v > 47 && v < 56 ? (v - 47) / 9 : 0, i = net ? F[47] : n === 48 ? fini : F[n] || fini; cx.clearRect(0, 0, 1080, 1920); cx.imageSmoothingQuality = 'high'; const d = { ardoise: 110, tuile: 110, zinc: 150 }[D.scene] || 0; if (d) cx.drawImage(i, 0, 0, i.width, 2, 0, 0, 1080, d + 2); cx.drawImage(i, 0, d, 1080, 1920); if (ciel && n < 48) cx.drawImage(ciel, 0, 0); if (net) { cx.globalAlpha = net; if (d) cx.drawImage(fini, 0, 0, fini.width, 2, 0, 0, 1080, d + 2); cx.drawImage(fini, 0, d, 1080, 1920); cx.globalAlpha = 1; } }
addEventListener('scroll', parallaxe, { passive: true });

// ---- le film : 30 images par seconde, chaque geste à sa seconde
const ease = u => u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2, y = (s, m = 46) => () => { const e = $(s); return e.getBoundingClientRect().top + scrollY - m; };
const DEF = [[3.75, 4.6, y('.serv', 0)], D.peau === 'toit' || D.peau === 'jardin' ? [6.55, 7.4, y('.outil', 0)] : [5.0, 6.5, () => y('.outil', 0)() - 330], ...(D.peau === 'toit' || D.peau === 'jardin' ? [] : [[6.75, 7.4, y('.outil', 0)]]), [10.25, 11.05, y('.zone', 0)], [12.1, 12.95, y('.chant', 10)], [13.35, 14.1, y('.devis', -10)], [15.35, 15.85, () => y('#envoi', 420)()]];
const GESTES = [...(D.peau === 'toit' || D.peau === 'jardin' ? [[4.95, () => $$('.ligne')[1]], [5.85, () => $$('.ligne')[2] || $$('.ligne')[0]]] : []), [7.85, () => bt[1]], [8.7, () => bt[2]], ...(bt[3] ? [[9.5, () => bt[3]]] : []), [14.35, () => $('.q1 button')], [14.95, () => $('.q2 button')], [16.05, () => $('#envoi')]];
const DUREE = 20.2; let faits = 0, sc = DEF.map(d => ({ a: d[0], b: d[1], f: d[2] })), pos = 0; const doigt = $('#doigt'), vies = new Map();
function avance(t) {
  // le toit se défait, puis se refait : la première image est la page finie, c'est elle qu'on voit avant de lancer la vidéo
  if (cv) dessine(t < .75 ? 99 : t < 1.4 ? 48 - (48 - bas) * ease((t - .75) / .65) : t < (volet ? 1.7 : 1.5) ? bas : bas + (t - (volet ? 1.7 : 1.5)) * 30);
  if (photo) {   // bois : le trait de cote se tire, puis la photo monte ; jardin : la bande tondue avance
    const v = $('.ouv .vif'), o = t < .75 ? 1 : t < 1.25 ? 1 - ease((t - .75) / .5) : 0;
    if (D.peau === 'bois') { const l = Math.max(o, ease(Math.min(1, Math.max(0, (t - 1.3) / .5)))), u = Math.max(o, ease(Math.min(1, Math.max(0, (t - 1.65) / .8)))); $('.cote').style.transform = `scaleY(${l})`; v.style.clipPath = `inset(${100 * (1 - u)}% 0 0 0)`; v.style.transform = `scale(${1.12 - .1 * Math.min(1, t / 4.5)})`; }
    else { const u = Math.max(o, ease(Math.min(1, Math.max(0, (t - 1.35) / 1.15)))); v.style.clipPath = `polygon(0 0, ${u * 130}% 0, ${u * 130 - 30}% 100%, 0 100%)`; const b = $('.lame'); b.style.opacity = u > 0 && u < 1 && t > 1.3 ? 1 : 0; b.style.transform = `translateX(${u * 468 - 54}px) skewX(-9.6deg)`; }
  }
  for (const s of sc) { if (t < s.a) break; if (s.y1 === undefined) { s.y0 = pos; s.y1 = Math.min(s.f(), document.body.scrollHeight - innerHeight); } pos = s.y0 + (s.y1 - s.y0) * ease(Math.min(1, (t - s.a) / (s.b - s.a))); }
  scrollTo(0, pos); while (faits < GESTES.length && t >= GESTES[faits][0]) { const e = GESTES[faits++][1](); e.click(); }
  { const k = Math.floor((t - 15.25) / .05); if (k > 0) { champ.textContent = NUM.slice(0, Math.min(k, NUM.length)); champ.style.color = 'var(--encre)'; champ.style.fontWeight = 600; } }
  parallaxe(); carte(Math.max(0, Math.min(1, (t - 10.75) / 1.1)));
  for (const a of document.getAnimations()) { if (!vies.has(a)) { vies.set(a, t); a.pause(); } const d = (t - vies.get(a)) * 1000, f = a.effect.getComputedTiming().endTime; if (d >= f) { a.finish(); } else a.currentTime = d; }
  const g = GESTES.find(g => t > g[0] - .32 && t < g[0] + .2); if (g) { const r = g[1]().getBoundingClientRect(), k = t - g[0], h = Math.min(r.height, 60), coche = r.width > 200 && g[0] > 14 && g[0] < 16; doigt.style.transform = `translate(${r.left + (coche ? 10 : Math.min(r.width * .5, 230))}px,${r.top + h / 2}px) scale(${k < 0 ? 1.25 - .45 * ease(1 + k / .32) : .8 + .5 * k / .2})`; doigt.style.opacity = k < 0 ? Math.min(1, (k + .32) / .14) : Math.max(0, 1 - k / .2); } else doigt.style.opacity = 0;
  const f = (t - 16.95) / .5; $('#fin').style.visibility = f > 0 ? 'visible' : 'hidden'; $('#fin').style.clipPath = `inset(${Math.max(0, 100 * (1 - ease(Math.min(1, Math.max(0, f)))))}% 0 0 0)`; $$('#fin p,#fin small').forEach((p, i) => { const u = Math.min(1, Math.max(0, (t - 17.2 - i * .22) / .4)); p.style.opacity = u; p.style.transform = `translateY(${18 * (1 - ease(u))}px)`; });
}
const NUM = '06 39 98 00 12', champ = $('.champ');
window.DUREE = DUREE; window.avance = avance; window.pret = prepare().then(() => true, e => String(e));
