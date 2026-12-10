import { getSessions } from './seed.mjs'
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1')); const p = await ctx.newPage(); const errs = []
p.on('pageerror', e => errs.push(e.message))
const IDB = () => getSessions(p)
await p.goto('http://localhost:4173/#/tabs/home'); await p.waitForTimeout(1500)
const BENCH = 'Wyciskanie sztangi na ławce płaskiej'
async function dlgClose(choice = 'Zostaw') { const z = p.locator('.dlg-btn', { hasText: choice }); if (await z.first().isVisible().catch(() => false)) { await z.first().click(); await p.waitForTimeout(400); return true } return false }
async function startPush() { await p.goto('http://localhost:4173/#/tabs/home'); await p.reload(); await p.waitForTimeout(1500); await p.goto('http://localhost:4173/#/plan/0'); await p.reload(); await p.waitForTimeout(1200); await p.getByText('Rozpocznij trening').click(); await p.waitForTimeout(1300) }
// ---- workout 1: no history
await startPush()

await dlgClose()
// set bench 80 kg x 8 for all sets via picker "all"
const sets = p.locator('.set:visible')
expect(await sets.count() === 3, 'bench press has 3 sets', await sets.count())
for (let i = 0; i < 3; i++) {
  await p.evaluate(({ i, BENCH }) => 0, { i, BENCH })
}
// type weights by + button from 0 quickly: use picker
await p.locator('.weight:visible').first().click(); await p.waitForTimeout(600)
const sheetText = await p.locator('.sheet').innerText().catch(() => '')
expect(/Seria 1/.test(sheetText), 'wheel picker opens for set 1', sheetText.slice(0, 40))
// set value via evaluate on vue state is hard; instead press quick +step buttons
await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(400)
for (let i = 0; i < 3; i++) { const row = p.locator('.set:visible').nth(i); for (let k = 0; k < 8; k++) await row.locator('button.step').nth(1).click(); for (let k = 0; k < 2; k++) await row.locator('button.rstep').nth(1).click() }
// tick 3 sets with RIR 2,1,0
for (let i = 0; i < 3; i++) { await p.locator('button.check:visible').nth(i).click(); await p.waitForTimeout(250); await p.locator('.set:visible').nth(i).locator('.rir-b').nth([2, 1, 0][i]).click(); await p.waitForTimeout(250) }
await p.waitForTimeout(1200)

const S1 = await IDB(); const cur = Object.values(S1).find(s => !s.finished)
expect(JSON.stringify(cur.ex[BENCH].map(x => [x.w, x.r, x.d, x.q])) === JSON.stringify([[20, 8, true, 2], [40, 8, true, 1], [60, 8, true, 0]]), 'picked weights, reps and reserve saved', cur.ex[BENCH])
// finish -> summary -> save
await p.locator('.tb-finish').click(); await p.waitForTimeout(800); await dlgClose('Zakończ'); 
expect(await p.locator('.done-screen').isVisible(), 'end-of-workout summary shown')
// small phone: the save button must be on screen without scrolling (a long summary used to push it out of reach)
await p.setViewportSize({ width: 375, height: 560 }); await p.waitForTimeout(300)
{ const bb = await p.locator('.save-btn').boundingBox(); expect(bb && bb.y + bb.height <= 560 && bb.y > 0, 'save button reachable on a small screen', bb) }
const sc = await p.locator('.done-screen').evaluate(e => getComputedStyle(e).overflowY)
expect(sc === 'auto', 'summary scrolls', sc)
await p.locator('.save-btn').click(); await p.waitForTimeout(1200); expect(/\/tabs\/home/.test(p.url()), 'saving goes back to Start', p.url())
// ---- history -> session view
await p.goto('http://localhost:4173/#/tabs/history'); await p.reload(); await p.waitForTimeout(1500)
await p.locator('.hist-list ion-item').first().click(); await p.waitForTimeout(1200)
expect((await p.locator('.set').allInnerTexts()).filter(t => t.includes('zapas')).length === 3, 'workout summary shows the reserve of each set')
{ const o = await p.locator('.hero .org:visible').first().innerText(); expect(/Zapisany na żywo w apce · serie \d+:\d\d–\d+:\d\d/.test(o), 'live workout: origin line with tick times', o) }
{ const vs = await p.locator('.exs .vs:visible').allInnerTexts(); expect(vs.length >= 1 && vs.every(t => /sugestii|Sugestia/.test(t)), 'suggested vs lifted shown per exercise', vs) }
expect(await p.locator('.sh-share:visible').count(), 'old workout can be shared from the top bar')
await p.locator('.sh-share:visible').click(); await p.waitForTimeout(2500)
expect(await p.locator('.ss-pic img').count() >= 1, 'workout story opens from an old workout')
await p.locator('.ss-x').click(); await p.waitForTimeout(500)
// ---- workout 2: suggestion uses RIR
await startPush()

await dlgClose('Ustaw'); const S2 = await IDB(); { const w2 = Object.values(S2).find(s => !s.finished).ex[BENCH]; expect(w2.length === 3 && w2.every(x => x.w === 60 && x.r === 8 && !x.d), 'next workout: coach fills 60 kg × 8 (the main working weight, top of the range reached once)', w2) }
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs); await b.close()
