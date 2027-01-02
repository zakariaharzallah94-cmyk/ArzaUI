// Les vraies pages du portfolio filmées image par image (../pub-portfolio/filme.cjs, SCENES=./scenes.cjs, SEQ=/home/user/pub3d/message/seq/)
const ease = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2, pause = async (t, n) => { for (let i = 0; i < n; i++) await t(); };
const cles = (f, K) => { for (let i = 1; i < K.length; i++) if (f <= K[i][0]) { const [a, x] = K[i - 1], [b, y] = K[i]; return x + (y - x) * ease(Math.max(0, (f - a) / (b - a))); } return K.at(-1)[1]; };
const clic = s => p => p.evaluate(s => document.querySelector(s).click(), s);
const defile = (v, max) => p => p.evaluate(([v, max]) => { const f = document.querySelector('#film'); scrollTo(0, f.getBoundingClientRect().top + scrollY + (f.offsetHeight - innerHeight) * v / max); }, [v, max]);
const pret = (vus = []) => async (p, t) => { await p.evaluate(() => document.documentElement.style.scrollBehavior = 'auto'); await p.waitForTimeout(3500); await pause(t, 30); for (const v of vus) { await v(p); await pause(t, 25); await p.waitForTimeout(500); } await pause(t, 60); };
const fixe = v => p => p.evaluate(v => window.Film.fixe(v), v);
module.exports = {
  lormeau: { url: 'lormeau/index.html', prep: pret([40, 82, 122, 160, 0].map(v => defile(v, 160))), chaque: (p, f) => defile(cles(f, [[0, 0], [12, 0], [58, 64], [112, 78], [122, 96], [172, 132], [192, 160], [230, 160]]), 160)(p) },
  altana: { url: 'altana/index.html', prep: pret([40, 100, 160, 14].map(fixe)), chaque: (p, f) => fixe(cles(f, [[0, 14], [8, 14], [70, 150]]))(p) },
  piscine: { url: 'piscine/index.html', prep: pret([40, 100, 150, 4].map(fixe)), chaque: (p, f) => fixe(cles(f, [[0, 4], [6, 4], [78, 150]]))(p) },
  lagrive: { url: 'lagrive/index.html', prep: pret(), actes: { 8: clic('#ouvre') } },
  horloger: { url: 'horloger/index.html', prep: pret([60, 120, 200, 0].map(v => defile(v, 231))), chaque: (p, f) => defile(cles(f, [[0, 0], [6, 0], [80, 130]]), 231)(p) },
  restaurant: { url: 'restaurant/index.html', prep: pret(), actes: { 14: clic('#ap') } },
};
