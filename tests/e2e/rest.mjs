import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await load(p, seed())
const startW = async () => { await p.goto('http://localhost:4173/#/plan/0'); await p.reload(); await p.waitForTimeout(1500); await p.locator('.go:visible').click(); await p.waitForTimeout(1800); await p.locator('.dlg-btn:visible').last().click().catch(() => {}); await p.waitForTimeout(300) }
await startW(); await p.locator('button.check:visible').first().click(); await p.waitForTimeout(700)
expect(!(await p.locator('.rest-bar').count()) && !(await p.locator('.idx.ty').count()), 'default: no rest timer, no set types')
await p.locator('.tb-trash:visible').click(); await p.waitForTimeout(500); await p.locator('.dlg-btn:has-text("Usuń"):visible').first().click(); await p.waitForTimeout(1000)
await p.goto('http://localhost:4173/#/settings/details'); await p.reload(); await p.waitForTimeout(1500)
for (const t of ['Minutnik przerwy', 'Rodzaje serii']) await p.locator('.toggles button.row', { hasText: t }).click()
await p.waitForTimeout(300)
// one rest for every exercise (the per-exercise rest is covered by restby.mjs)
await p.locator('.toggles button.row', { hasText: 'Przerwa według ćwiczenia' }).click(); await p.waitForTimeout(300)
const rr = p.locator('.row.every', { hasText: 'Czas przerwy' }); await rr.locator('button[aria-label="Mniej"]').click(); await rr.locator('button[aria-label="Mniej"]').click()
expect(await rr.locator('b.num, .stepper b').last().innerText() === '1:30', 'rest time set to 1:30')
await startW()
const ty = p.locator('.idx.ty:visible').first(); await ty.click(); expect(await ty.innerText() === 'R', 'tap the set number → warm-up (R)')
await p.locator('button.check:visible').first().click(); await p.waitForTimeout(700)
expect(/Przerwa 1:[23]\d/.test((await p.locator('.rest-bar').innerText()).replace(/\s+/g, ' ')), 'rest bar starts after a ticked set', await p.locator('.rest-bar').innerText())
await p.locator('.rest-bar button', { hasText: '+15' }).click(); await p.waitForTimeout(300); { const t = await p.locator('.rest-t b').innerText(); const sec = +t.split(':')[0] * 60 + +t.split(':')[1]; expect(sec > 90 && sec <= 105, '+15 s adds time', t) }

await p.clock?.fastForward?.(1).catch?.(() => {})
await p.locator('.rest-bar .skip').click(); await p.waitForTimeout(400); expect(!(await p.locator('.rest-bar').count()), 'skip closes the rest bar')
// warm-up set must not be a record: tick set 2 normal heavier? check summary volume ignoring warm-up
await p.locator('.tb-finish:visible').click(); await p.waitForTimeout(1200)
expect(/0\/19 serii/.test((await p.locator('.done-stats').innerText()).replace(/\s+/g, ' ')), 'a warm-up is not a set in the summary (not ticked, not planned – like everywhere, metrics.setCounts)', await p.locator('.done-stats').innerText())
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs); await b.close()
