// Écran du téléphone image par image (60 i/s) → /home/user/pub3d/fuite/ecran/NNNN.jpg ; node ecran.cjs [essai t1,t2…]
const { chromium } = require('playwright'), fs = require('fs'); const D = __dirname, T = JSON.parse(fs.readFileSync(D + '/temps.json')), O = '/home/user/pub3d/fuite/ecran', LO = '/home/user/pub3d/ardoise/site/'
const lorm = t => 'file://' + LO + String(Math.round(Math.min(230, Math.max(0, (t - T.site1 - .42) * 135)))).padStart(4, '0') + '.jpg'
;(async () => {
  const essai = process.argv[2] == 'essai', L = essai ? process.argv[3].split(',').map(Number) : []; if (!essai) { const [k, n] = (process.argv[2] || '0/1').split('/').map(Number); let i = 0; for (let f = Math.floor((T.tel1 - .05) * 60); f <= T.fin3d * 60 + 4; f++) if (f / 60 <= T.matin + .05 || f / 60 >= T.tel2 - .05) if (i++ % n == k) L.push(f / 60) }
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 711, height: 1555 } }); p.on('pageerror', e => console.log('ERREUR', e.message)); await p.goto('file://' + D + '/ecran.html'); await p.evaluate(t => init(t), T); fs.mkdirSync(O, { recursive: true })
  for (const t of L) { await p.evaluate(([t, l]) => rendre(t, l), [t, t >= T.tel2 - .3 ? lorm(t) : null]); await p.screenshot({ path: essai ? `${O}/e-${t}.jpg` : `${O}/${String(Math.round(t * 60)).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 94 }) }
  await b.close(); console.log('ECRAN', L.length)
})()
