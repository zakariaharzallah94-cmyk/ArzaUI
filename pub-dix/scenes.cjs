// Manipulations filmées sur les vraies pages (../pub-portfolio/filme.cjs, SCENES=./scenes.cjs, SEQ=/home/user/pub3d/dix/seq/). Affiche où le doigt se pose, en pixels de la vidéo.
const pause = async (p, t, n) => { for (let i = 0; i < n; i++) await t(); }, ease = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
const cles = (f, K) => { for (let i = 1; i < K.length; i++) if (f <= K[i][0]) { const [a, x] = K[i - 1], [b, y] = K[i]; return x + (y - x) * ease(Math.max(0, (f - a) / (b - a))); } return K.at(-1)[1]; };
const sec = (id, d = 0) => p => p.evaluate(([id, d]) => scrollTo(0, document.querySelector(id).getBoundingClientRect().top + scrollY + d), [id, d]);
const doigt = async (p, s, f) => console.log(f, s, await p.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), q = e.type === 'range' ? 16 + (r.width - 32) * (e.value - e.min) / (e.max - e.min) : r.width / 2; return [Math.round((r.x + q) * 8 / 3), Math.round((r.y + r.height / 2) * 8 / 3)]; }, s));
const clic = (s, f) => async p => { await doigt(p, s, f); await p.evaluate(s => document.querySelector(s).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })), s); };
const regle = (s, K) => async (p, f) => { const v = cles(f, K); await p.evaluate(([s, v]) => { const e = document.querySelector(s); if (Math.abs(e.value - v) >= (+e.step || 1) * .5) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } }, [s, v]); if (K.some(k => k[0] === f)) await doigt(p, s, f); };
const la = (id, d, suite) => async (p, t) => { await p.evaluate(() => document.documentElement.style.scrollBehavior = 'auto'); await p.waitForTimeout(1200); await sec(id, d - 300)(p); await pause(p, t, 6); await sec(id, d)(p); await suite?.(p); await p.waitForTimeout(900); await pause(p, t, 50); };
const A = o => Object.fromEntries(Object.entries(o).map(([f, s]) => [f, clic(s, f)]));
module.exports = {
  cape: { url: 'cape/index.html', prep: la('#cape', 300), actes: A({ 28: '#cape .co button:nth-child(3)', 54: '#cape .co button:nth-child(4)' }) },
  lunettes: { url: 'lunettes/index.html', prep: la('#net', 0), chaque: async (p, f) => { const x = cles(f, [[0, 280], [34, 130], [70, 290], [96, 170]]), y = cles(f, [[0, 232], [34, 300], [70, 400], [96, 470]]); await p.mouse.move(x, y); if (f % 24 === 0) console.log(f, Math.round(x * 8 / 3), Math.round(y * 8 / 3)); } },
  trattoria: { url: 'trattoria/index.html', prep: la('#table', 250), actes: A({ 20: '#jours label:nth-child(5) input', 38: '#heures label:nth-child(4) input', 56: '#nb label:nth-child(4) input' }) },
  vauquelot: { url: 'vauquelot/index.html', prep: la('#calc', 245), chaque: async (p, f) => { await regle('#h', [[0, 272], [16, 272], [44, 325], [60, 325]])(p, f); await regle('#l', [[0, 400], [56, 400], [86, 520]])(p, f); } },
  choco: { url: 'chocolatier/index.html', prep: la('#boite', 262), actes: A({ 18: '#so button[data-i="0"]', 32: '#so button[data-i="2"]', 46: '#so button[data-i="1"]', 60: '#so button[data-i="0"]' }) },
  tierce: { url: 'horloger/index.html', prep: la('#votre', 262), actes: A({ 22: '#cad button[data-c=nuit]', 54: '#cad button[data-c=saumon]' }) },
  lormeau: { url: 'lormeau/index.html', prep: la('#aide', 60), actes: A({ 22: '#aide .cas button:nth-child(2)', 52: '#aide .cas button:nth-child(3)' }) },
  lagrive: { url: 'lagrive/index.html', prep: la('#ou', 20), actes: A({ 22: '#ou .auto path[data-z=capot]', 52: '#ou .pa button:nth-child(2)' }) },
  altana: { url: 'altana/index.html', prep: la('#dates', 238), actes: A({ 20: '#dates .chs button:nth-child(2)', 44: '#dates .chs button:nth-child(1)' }) },
  piscine: { url: 'piscine/index.html', prep: la('#taille', 0), chaque: async (p, f) => { await regle('#lo', [[0, 9], [14, 9], [42, 11.5], [58, 11.5]])(p, f); await regle('#la', [[0, 4], [54, 4], [82, 5.5]])(p, f); } },
};
