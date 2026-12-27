// Titres, lettrages des camions et aimant → public/c-<id>.png (fond transparent)
const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1512, height: 900 } })
  await p.goto('file://' + __dirname + '/calques.html'); await p.evaluate(() => document.fonts.ready)
  for (const e of await p.$$('div[id]')) await e.screenshot({ path: __dirname + '/public/c-' + await e.getAttribute('id') + '.png', omitBackground: true })
  await b.close(); console.log('calques')
})()
