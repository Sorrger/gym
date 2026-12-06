import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await load(p, seed())
await p.evaluate(async () => { await new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const tx = r.result.transaction('keyval', 'readwrite'); const W = {}; [[20,104.2],[14,103.6],[10,103.5],[6,103.1],[3,102.9],[1,102.6],[0,102.7]].forEach(([n,kg]) => W[new Date(Date.now()-n*864e5).toISOString().slice(0,10)] = { kg, t: 1 }); tx.objectStore('keyval').put(W, 'weights'); tx.oncomplete = res } }) })
await p.goto('http://localhost:4173/#/settings/details'); await p.reload(); await p.waitForTimeout(1500)
await p.screenshot({ path: 'pr-set.png', fullPage: false })
// default workout: popup + warmup
const startW = async () => { await p.goto('http://localhost:4173/#/plan/0'); await p.reload(); await p.waitForTimeout(1500); await p.locator('.go:visible').click(); await p.waitForTimeout(1800) }
await startW()
expect(!(await p.locator('.dlg:visible').count()) && await p.locator('.warm:visible').count() && await p.locator('.tip-chip:visible').count(), 'default: quiet coach (no pop-up), warm-up card and the coach row')
await p.locator('.dlg-btn:visible').last().click().catch(() => {}); await p.waitForTimeout(400)
await p.locator('button.check:visible').first().click(); await p.waitForTimeout(500)
expect(await p.locator('.rir:visible').count(), 'default: reserve chips after a ticked set')
await p.locator('.tb-trash:visible').click(); await p.waitForTimeout(500); await p.locator('.dlg-btn.danger:visible, .dlg-btn:has-text("Usuń"):visible').first().click(); await p.waitForTimeout(1200)
// switch everything off
await p.goto('http://localhost:4173/#/settings/details'); await p.reload(); await p.waitForTimeout(1500)
await p.locator('.coach-opt', { hasText: 'Wyłączone' }).click()
for (const t of ['Rady w trakcie', 'Zapas powtórzeń', 'Rozgrzewka', 'Przejdź dalej', 'Lżejszy tydzień']) await p.locator('.toggles button.row', { hasText: t }).click()
await p.waitForTimeout(400)
expect(await p.locator('.sw-t.on').count() === 2 && await p.locator('.every').count(), 'settings: switches after turning things off')
await p.reload(); await p.waitForTimeout(1500)
expect(await p.locator('.sw-t.on').count() === 2 && (await p.locator('.coach-opt.on b').allInnerTexts()).join() === 'Wyłączone', 'settings survive a reload')
await startW()
expect(!(await p.locator('.dlg:visible').count()) && !(await p.locator('.warm:visible').count()) && !(await p.locator('.tip-chip:visible').count()), 'everything off: no pop-up, no warm-up, no coach row')
await p.locator('button.check:visible').first().click(); await p.waitForTimeout(500)
expect(!(await p.locator('.rir:visible').count()), 'reserve off: no chips')
await p.locator('.tb-trash:visible').click(); await p.waitForTimeout(500); await p.locator('.dlg-btn.danger:visible, .dlg-btn:has-text("Usuń"):visible').first().click(); await p.waitForTimeout(1200)
// weight goal
await p.goto('http://localhost:4173/#/weight'); await p.reload(); await p.waitForTimeout(1500)
const cutV = await p.locator('.card.verdict b').textContent(); expect(cutV === 'Idealne tempo', 'cut goal: slow loss is the ideal pace', cutV)
const pickGoal = async t => { await p.locator('.wpanel:visible button.goal').click(); await p.waitForTimeout(400); await p.locator('.dlg-chip:visible', { hasText: t }).first().click(); await p.locator('.dlg-btn:visible', { hasText: 'Zapisz' }).click(); await p.waitForTimeout(500) }
expect(/Redukcja/.test(await p.locator('.wpanel:visible button.goal').innerText()), 'goal row shows the profile goal')
await pickGoal('Masa'); { const v = await p.locator('.card.verdict b').textContent(); expect(v && v !== cutV, 'bulk goal: losing weight is not "ideal" any more', v) }

await pickGoal('Forma'); { const f = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const q = r.result.transaction('keyval').objectStore('keyval').get('profile'); q.onsuccess = () => res(q.result.info?.focus) } })); expect(f === 'fit', 'goal picked on the weight screen is saved in the profile', f) }
expect(/"coach":"off"/.test(await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const q = r.result.transaction('keyval').objectStore('keyval').get('profile'); q.onsuccess = () => res(JSON.stringify(q.result.prefs)) } }))), 'settings stored with the account')
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs); await b.close()
