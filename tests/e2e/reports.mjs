// Monthly / yearly reports: Postępy → Przegląd cards, figure with % per body part, records, body, Start card, share
import { launch } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
const fail = m => console.log('FAIL ' + m)
const S0 = seed()
// two earlier rounds of the same workouts: the first 2 of each exercise only find the weight (stats.CALIB)
const S = { ...S0 }
for (const back of [50, 43]) for (const s of Object.values(S0)) { const d = new Date(Date.parse(s.date + 'T12:00') - back * 864e5).toISOString().slice(0, 10); S['c' + back + s.id] = { ...s, id: 'c' + back + s.id, date: d, started: s.started - back * 864e5, updated: s.updated - back * 864e5 } }
await load(p, S)
// weigh-ins + circumferences spread over the seeded weeks
// days back from the end of the month the report opens on (last month in the first week of a month)
// the report opens on the month of the first seeded workout: weigh-ins + circumferences all end inside that month
// (anchor = its last day, or today when it is this month), whatever day of the month the tests run on
const month = Object.values(S0).map(s => s.date).sort()[0].slice(0, 7)
const [my, mm] = month.split('-').map(Number), now = new Date(), end = new Date(my, mm, 0, 12)
const anchor = end < now ? end : now
const iso = n => new Date(anchor.getTime() - n * 864e5).toISOString().slice(0, 10)
await p.evaluate(([W, M]) => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const tx = r.result.transaction('keyval', 'readwrite'); tx.objectStore('keyval').put(W, 'weights'); tx.objectStore('keyval').put(M, 'measures'); tx.oncomplete = res } }),
  [Object.fromEntries([18, 15, 12, 9, 6, 3, 1].map((n, i) => [iso(n), { kg: 90 - i * 0.3, t: 1 }])), { [iso(17)]: { v: { waist: 92, arm: 40 }, t: 1 }, [iso(2)]: { v: { waist: 90.5, arm: 40.5 }, t: 1 } }])
await p.goto('http://localhost:4173/#/tabs/progress/report/m/' + month); await p.reload(); await p.waitForTimeout(1800)
const txt = (await p.locator('ion-content:visible').last().innerText()).replace(/\s+/g, ' ')
console.log('report', month, '|', txt.slice(0, 260))
if (!(await p.locator('.rbody .call:visible').count())) fail('figure has % callouts')
if (!(await p.locator('.h-grid:visible div').count())) fail('headline numbers')
if (!(await p.locator('.exl .row:visible').count())) fail('exercise list')
if (!/Rekordy/.test(txt)) fail('records section')
if (!/Talia/.test(txt) || !/Waga/.test(txt)) { console.log('TXT', txt.slice(-900)); fail('body section (weight + circumferences)') }
// year
await p.locator('.rtabs button', { hasText: 'Rok' }).click(); await p.waitForTimeout(600)
if (!(await p.locator('.months:visible .m-col').count())) fail('year: months chart')
// back a period with nothing → empty card
await p.locator('.nav-b').first().click(); await p.waitForTimeout(500)
if (!(await p.locator('.empty:visible').count())) fail('empty year card')
// share copies a text when the share sheet is missing
await p.locator('.nav-b').last().click(); await p.waitForTimeout(500)
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'])
await p.evaluate(() => { delete navigator.share })
await p.locator('.txt-share:visible').click(); await p.waitForTimeout(500)
const clip = await p.evaluate(() => navigator.clipboard.readText())
console.log('share:', clip.replace(/\n/g, ' | '))
if (!clip.startsWith('Inch Up')) fail('share text')
// story picture: sheet opens with a ready preview, styles switch
await p.locator('.share:visible').click(); await p.waitForTimeout(3500)
const nPics = await p.locator('.ss-pic img').count()
console.log('slides', nPics)
if (nPics < 4) fail('report story has several slides (strength, trainings, calendar, best)')
await p.locator('.ss-prev').evaluate(e => e.scrollTo({ left: e.clientWidth * 2 })); await p.waitForTimeout(600)
const dot = (await p.locator('.ss-dots .on').innerText()).trim()
console.log('slide 3:', dot)
if (dot !== 'Kalendarz') fail('swiping shows the calendar slide')
// tick two pictures with the round checks → the button shares those two
await p.locator('.ss-check').nth(2).click(); await p.locator('.ss-prev').evaluate(e => e.scrollTo({ left: 0 })); await p.waitForTimeout(500)
await p.locator('.ss-check').first().click(); await p.waitForTimeout(300)
const lbl = (await p.locator('.ss-share').innerText()).trim()
console.log('button:', lbl)
if (!/zaznaczone \(2\)/.test(lbl)) fail('two ticked pictures change the button')
await p.locator('.ss-all').click(); await p.waitForTimeout(200)
if ((await p.locator('.ss-check.on').count()) !== nPics) fail('select all')
await p.locator('.ss-all').click(); await p.waitForTimeout(200)
if (await p.locator('.ss-check.on').count()) fail('deselect all')
const sz = await p.evaluate(() => { const i = document.querySelector('.ss-prev img'); return i ? [i.naturalWidth, i.naturalHeight] : null })
console.log('story', sz)
if (!sz || sz[0] !== 1080 || sz[1] !== 1920) fail('story picture 1080 × 1920 in the preview')
const src1 = await p.locator('.ss-prev img').first().getAttribute('src')
await p.locator('.ss-styles button', { hasText: 'Jasny' }).click(); await p.waitForTimeout(2500)
if ((await p.locator('.ss-prev img').first().getAttribute('src')) === src1) fail('story style changes the picture')
await p.locator('.ss-x').click(); await p.waitForTimeout(600)
// Postępy → Przegląd shows both report cards and opens one
await p.goto('http://localhost:4173/#/tabs/progress'); await p.reload(); await p.waitForTimeout(1500)
if ((await p.locator('.rep:visible').count()) !== 2) fail('two report cards in Postępy')
await p.locator('.rep:visible').first().click(); await p.waitForTimeout(1300)
if (!p.url().includes('/tabs/progress/report/m/')) fail('report card opens the monthly report')
// Start card in the first week of a month (tab button: a goto-only chain can keep the old tab page)
await p.locator('#tab-button-home').click(); await p.waitForTimeout(1500)
await p.waitForTimeout(800); const early = new Date().getDate() <= 7, card = await p.locator('.rep-card:visible').count()
console.log('start card', card, 'early', early)
if (early && !card) fail('Start shows last month\'s report in the first week')
if (card) { await p.locator('.rc-x').click(); await p.waitForTimeout(400); if (await p.locator('.rep-card:visible').count()) fail('hiding the card') }
console.log('errs', errs)
if (errs.filter(e => !/ionPageElement/.test(e)).length) fail('page errors')
await b.close()
