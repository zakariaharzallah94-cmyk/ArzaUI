// Photo de profil TikTok / Instagram d'Aplomb (1080 × 1080, recadrée en rond par les applis). node logo.cjs
const { chromium } = require('playwright');
const S = 48, X = (x) => 540 + (x - 14) * S, Y = (y) => 236 + (y - 9.4) * S, P = (...a) => a.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ');
const haut = [[10.6, 9.4], [17.4, 9.4], [19.2, 13.6], [14, 23.4], [8.8, 13.6]];
const logo = (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080"><defs>
<radialGradient id="f" cx="50%" cy="36%" r="78%"><stop offset="0" stop-color="${c.f[0]}"/><stop offset=".6" stop-color="${c.f[1]}"/><stop offset="1" stop-color="${c.f[2]}"/></radialGradient>
<filter id="o" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="26"/></filter></defs>
<rect width="1080" height="1080" fill="url(#f)"/>
<polygon points="${P(...haut)}" fill="#000" opacity="${c.ombre}" transform="translate(16 30)" filter="url(#o)"/>
<rect x="525" y="0" width="30" height="${Y(9.4) + 4}" fill="${c.fil}"/>
<g stroke-linejoin="round" stroke-width="10">${[[haut, c.p[0]], [[[14, 9.4], [17.4, 9.4], [19.2, 13.6], [14, 13.6]], c.p[1]], [[[8.8, 13.6], [14, 13.6], [14, 23.4]], c.p[2]], [[[14, 13.6], [19.2, 13.6], [14, 23.4]], c.p[3]]].map(([p, k]) => `<polygon points="${P(...p)}" fill="${k}" stroke="${k}"/>`).join('')}</g></svg>`;
const V = {
  vert: { f: ['#1a6b50', '#0f4c3a', '#0a3226'], fil: '#fff', ombre: .38, p: ['#ffdc85', '#ffc53d', '#ffc53d', '#df9c10'] },
  jaune: { f: ['#ffd768', '#ffc53d', '#f3b21f'], fil: '#0a3226', ombre: .22, p: ['#1c7457', '#0f4c3a', '#0f4c3a', '#0a3226'] },
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1080 } });
  for (const [n, c] of Object.entries(V)) { await p.setContent(`<style>body{margin:0}svg{display:block}</style>${logo(c)}`); await p.screenshot({ path: `${__dirname}/aplomb-profil-${n}.png` }); }
  const im = (n, t) => `<span style="display:inline-block;width:${t}px;height:${t}px;border-radius:50%;overflow:hidden;margin:18px"><svg width="${t}" height="${t}" viewBox="0 0 1080 1080">${logo(V[n]).replace(/^<svg[^>]*>|<\/svg>$/g, '').replaceAll('"f"', `"f${n}${t}"`).replaceAll('#f)', `#f${n}${t})`)}</svg></span>`;
  await p.setViewportSize({ width: 1000, height: 620 }); await p.setContent(`<body style="margin:0;background:#fff">${['vert', 'jaune'].map((n) => `<div style="background:${n === 'vert' ? '#fff' : '#121212'};height:310px;display:flex;align-items:center">${[260, 150, 96, 56, 32].map((t) => im(n, t)).join('')}</div>`).join('')}`); await p.screenshot({ path: '/tmp/claude-0/s/901197260382/scratchpad/logo.png' });
  await b.close();
})();
