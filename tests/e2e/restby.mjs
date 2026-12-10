// Rest per exercise in settings (switch + two steppers, one value when off) and the plan editor's per-training sets hint.
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await load(p, seed())
await p.goto('http://localhost:4173/#/settings/training'); await p.reload(); await p.waitForTimeout(1500)
const sw = t => p.locator('.sw-row:visible', { hasText: t }).first(), row = t => p.locator('.row:visible', { hasText: t })
if (!(await row('Wielostawowe').count())) { await sw('Minutnik przerwy').click(); await p.waitForTimeout(500) }
expect(await row('Wielostawowe').count() && await row('Izolowane').count(), 'rest by exercise: two steppers shown', await p.locator('.ios-group:visible').first().innerText())
await sw('Przerwa według ćwiczenia').click(); await p.waitForTimeout(500)
expect(!(await row('Wielostawowe').count()) && await row('Czas przerwy').count(), 'rest by exercise off → one rest for all')
const saved = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const q = r.result.transaction('keyval').objectStore('keyval').get('profile'); q.onsuccess = () => res(q.result?.prefs?.restAuto) } }))
expect(saved === false, 'switch saved', saved)
// plan editor: a training with 4 × 4 sets of chest work → over 11 sets for the chest → hint
await p.goto('http://localhost:4173/#/plan/0/edit'); await p.reload(); await p.waitForTimeout(1500)
const plus = p.locator('.card.ex:visible .st button:has-text("+")')
for (let k = 0; k < Math.min(await plus.count(), 4); k++) for (let j = 0; j < 4; j++) { await plus.nth(k).click() }
await p.waitForTimeout(300)
expect(await p.locator('.card.many:visible').count(), 'many sets for one muscle in a training → hint')
expect(!errs.length, 'no page errors', errs)
await b.close()
