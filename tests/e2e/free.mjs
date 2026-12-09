// A workout without a plan (exercises added on the go, the picker opens by itself, the next one with "+"),
// "Te same ćwiczenia co ostatnio" the next time, and "Pomiń" for a missed training on Start.
import { launch } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load, getSessions } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
const fail = m => console.log('FAIL ' + m)
await load(p, seed())
const addOne = async q => {
  await p.locator('.ep-search:visible').fill(q); await p.waitForTimeout(400)
  await p.locator('.ep-row:visible').first().click(); await p.waitForTimeout(500)
  await p.locator('.ep-pick:visible').click(); await p.waitForTimeout(1200)
}
// 1) start from the Trening tab: empty workout, the exercise list opens by itself
await p.goto('http://localhost:4173/#/tabs/train'); await p.reload(); await p.waitForTimeout(1500)
await p.locator('.free:visible').click(); await p.waitForTimeout(800)
if (/#\/workout\//.test(p.url())) fail('a tap shows the description window first, not the workout')
await p.locator('button:visible', { hasText: 'Zacznij trening' }).click(); await p.waitForTimeout(1800)
if (!/#\/workout\//.test(p.url())) fail('free workout opened')
if (!(await p.locator('.ep-search:visible').count())) fail('exercise list opens by itself')
await addOne('face pull')
if ((await p.locator('.dots .dot:not(.add)').count()) !== 1) fail('first exercise added')
if (!(await p.locator('.ex h1:visible').count())) fail('exercise card shown')
// 2) the "+" in the footer adds the next one
await p.locator('.free-add:visible').click(); await p.waitForTimeout(1500)
await addOne('uginanie')
const n = await p.locator('.dots .dot:not(.add)').count(); console.log('exercises', n)
if (n !== 2) fail('second exercise added with +')
// tick one set and finish
await p.locator('.set .tick:visible, .set-check:visible, .chk:visible').first().click().catch(() => {}); await p.waitForTimeout(600)
const open = Object.values(await getSessions(p)).find(s => !s.finished)
console.log('free session day', open?.day, 'extras', open?.extra?.map(e => e[0]))
if (open?.day !== -1 || open?.extra?.length !== 2) fail('free session stored with its exercises')
// mark one set done in storage (UI tick classes vary), then finish from the header
await p.evaluate(async id => {
  const r = await new Promise(res => { const o = indexedDB.open('keyval-store'); o.onsuccess = () => res(o.result) })
  await new Promise(res => { const tx = r.transaction('keyval', 'readwrite'), st = tx.objectStore('keyval'), g = st.get('s:' + id); g.onsuccess = () => { const s = g.result; const k = Object.keys(s.ex)[0]; s.ex[k][0].d = true; s.finished = true; s.updated = Date.now(); st.put(s, 's:' + id) }; tx.oncomplete = res })
}, open.id)
// 2b) its summary links each exercise to its chart (also exercises never in the plan)
await p.goto('http://localhost:4173/#/session/' + open.id); await p.reload(); await p.waitForTimeout(1800)
const heads = p.locator('.ex-head.press:visible'); console.log('linked exercises', await heads.count())
if (!(await heads.count())) fail('summary links the exercise to its chart')
else {
  await heads.first().click(); await p.waitForTimeout(1500)
  if (!/#\/exercise\//.test(p.url())) fail('chart opened')
  const h = await p.locator('h1:visible, .t-large:visible').first().innerText().catch(() => ''); console.log('chart:', h)
  if (!h) fail('chart page shows the exercise')
}
// 3) next time: "Te same ćwiczenia co ostatnio"
await p.goto('http://localhost:4173/#/tabs/train'); await p.reload(); await p.waitForTimeout(1500)
await p.locator('.free:visible').click(); await p.waitForTimeout(800)
const copyBtn = p.locator('button:visible', { hasText: 'Te same ćwiczenia co ostatnio' })
if (!(await copyBtn.count())) fail('offer to repeat the last free workout')
else {
  await copyBtn.click(); await p.waitForTimeout(1800)
  const m = await p.locator('.dots .dot:not(.add)').count(); console.log('copied exercises', m)
  if (m !== 2) fail('the same exercises copied')
  if (await p.locator('.ep-search:visible').count()) fail('no auto picker when exercises are copied')
}
// 4) English
await p.evaluate(() => localStorage.setItem('lang', 'en'))
await p.goto('http://localhost:4173/#/tabs/train'); await p.reload(); await p.waitForTimeout(1800)
const t = await p.locator('.free:visible').innerText(); console.log('EN:', t.replace(/\n/g, ' | '))
if (!/Workout without a plan/.test(t)) fail('English label')
console.log('errs', errs); if (errs.filter(e => !/ionPageElement/.test(e)).length) fail('page errors')
await b.close()
