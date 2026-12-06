// Light week (deload): after 6 weeks of training the next workout is lighter with half the sets; "Dziś trenuj
// normalnie" brings the full plan back. The clock is pinned, so the seeded weeks never go stale.
import { putSessions } from './seed.mjs'
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
const plan = await import('../../src/plan.js')
const S = {}
const isoD = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
for (let w = 6; w >= 1; w--) for (const [off, day] of [[0, 0], [1, 1], [3, 2], [4, 3]]) {
  const d = new Date(2026, 10, 16 - w * 7 + off, 18), ex = {}
  plan.entriesOf(day, { ex: {} }).forEach((g, j) => {
    const base = 20 + j * 5 + (6 - w) * 2.5
    ex[g.key] = Array.from({ length: g.sets }, () => (g.unit === 'kg' ? { w: base, r: 8, d: true } : { w: 10, d: true }))
  })
  const id = 'z' + w + day, st = d.getTime()
  S[id] = { id, date: isoD(d), day, ex, started: st, finished: true, updated: st + 3600e3 }
}
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.clock.install({ time: new Date('2026-11-16T12:00:00') })
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await p.goto('http://localhost:4173/#/tabs/home'); await p.waitForTimeout(1200)
await putSessions(p, S); await p.reload(); await p.waitForTimeout(1500)
expect(await p.locator('.dl-card:visible').count(), 'Start: light-week card after 6 weeks of training')
await p.goto('http://localhost:4173/#/plan/0'); await p.reload(); await p.waitForTimeout(1300)
await p.locator('.go:visible').click(); await p.waitForTimeout(1500)
while (await p.locator('.dlg-btn:visible').count()) { await p.locator('.dlg-btn:visible').last().click(); await p.waitForTimeout(400) }
const setsNow = () => p.locator('.set:visible').count()
const bench = plan.entriesOf(0)[0]
expect(await p.locator('.tag.dl:visible').count(), 'workout is marked "Tydzień lżejszy"')
expect(await setsNow() === Math.ceil(bench.sets / 2), `half the sets (${Math.ceil(bench.sets / 2)} of ${bench.sets})`, await setsNow())
const w = parseFloat((await p.locator('.weight b:visible').first().innerText()).replace(',', '.'))
expect(w > 0 && w < 20 + 5 * 2.5, 'lighter than the last working weight', w)
await p.locator('.tag.dl:visible').click(); await p.waitForTimeout(600)
await p.locator('.dlg-btn:has-text("normalnie")').click(); await p.waitForTimeout(900)
expect(await setsNow() === bench.sets && !(await p.locator('.tag.dl:visible').count()), '"Dziś trenuj normalnie" → full sets, no light-week tag', await setsNow())
await p.goto('http://localhost:4173/#/tabs/home'); await p.reload(); await p.waitForTimeout(1300)
expect(!(await p.locator('.dl-card:visible').count()), 'Start: the light week is postponed')
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs)
await b.close()
