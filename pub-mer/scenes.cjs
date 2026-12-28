// Les sept sites filmés plein cadre (../pub-portfolio/filme.cjs, SCENES=./scenes.cjs, SEQ=/home/user/pub3d/mer/seq/), 60 images par seconde
const pause = async (t, n) => { for (let i = 0; i < n; i++) await t(); }, ease = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2, P = 'portfolio-sites/';
const cles = (f, K, e = ease) => { for (let i = 1; i < K.length; i++) if (f <= K[i][0]) { const [a, x] = K[i - 1], [b, y] = K[i]; return x + (y - x) * (K[i][2] || e)(Math.max(0, (f - a) / (b - a))); } return K.at(-1)[1]; }, lin = x => x;
const css = s => p => p.addStyleTag({ content: s }), clic = (s, i = 0) => p => p.evaluate(([s, i]) => document.querySelectorAll(s)[i].click(), [s, i]), va = y => p => p.evaluate(y => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, y); }, y);
const texte = t => p => p.evaluate(t => [...document.querySelectorAll('button,a')].find(e => e.textContent.includes(t)).click(), t);
const carreau = (p, f, c) => p.evaluate(([f, c]) => { [...document.querySelectorAll('button')].filter(b => b.style.getPropertyValue('--g'))[f].click(); document.querySelectorAll('.cou button')[c].click(); }, [f, c]);
module.exports = {
  bains: { url: P + 'bains/index.html', prep: async (p, t) => { await p.waitForTimeout(1200); await pause(t, 60); }, actes: { 48: p => carreau(p, 0, 2), 76: p => carreau(p, 2, 7) } },
  elec: { url: P + 'electricien/index.html', prep: async (p, t) => { await p.waitForTimeout(1200); await pause(t, 60); }, actes: Object.fromEntries([44, 54, 62, 69, 75, 80].map((f, i) => [f, clic('.rail button', i)])) },
  choco: { url: P + 'chocolatier/index.html', prep: async (p, t) => { await css('#c0 p,.ch.vite,.saute{opacity:0!important}')(p); await p.waitForTimeout(2500); await pause(t, 60); }, actes: { 6: texte('Plonger') } },
  tierce: { url: P + 'horloger/index.html', prep: async (p, t) => { await css('.scene .cartel,.cpt,#c0 .ac{opacity:0!important}')(p); await p.waitForTimeout(2500); for (const y of [500, 1000, 1500, 0]) { await va(y)(p); await p.waitForTimeout(600); await pause(t, 20); } await pause(t, 60); }, chaque: (p, f) => va(cles(f, [[0, 0], [34, 0], [84, 1430], [158, 1600, lin]]))(p) },
  boxe: { url: P + 'boxe/index.html', prep: async (p, t) => { await p.waitForTimeout(2500); await pause(t, 120); }, actes: Object.fromEntries([42, 72, 92].map(f => [f, p => p.touchscreen.tap(345, 250)])) },
  lagrive: { url: P + 'lagrive/index.html', prep: async (p, t) => { await css('#stop,#passe{opacity:0!important}')(p); await p.waitForTimeout(2500); await pause(t, 60); }, actes: { 6: texte('Allumer') } },
};
