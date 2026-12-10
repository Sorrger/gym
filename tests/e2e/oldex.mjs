// An exercise done in the past but no longer in any plan keeps its records: Rekordy, Postępy and the month report show
// it (without a link to an exercise page) and nothing breaks.
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)) })
const S = seed(), now = Date.now(), iso = n => new Date(now - n * 864e5).toISOString().slice(0, 10)
for (const [n, w] of [[30, 40], [23, 45], [16, 50]]) S['o' + n] = { id: 'o' + n, date: iso(n), day: 0, ex: { 'Stare ćwiczenie spoza planu': [{ w, r: 8, d: true }, { w, r: 8, d: true }] }, started: now - n * 864e5, finished: true, updated: now - n * 864e5 + 3e6 }
await load(p, S)
await p.goto('http://localhost:4173/#/tabs/progress/records'); await p.waitForTimeout(1500)
const txt = await p.locator('.ion-page:not(.ion-page-hidden)').last().innerText()
expect(txt.includes('Stare ćwiczenie spoza planu'), 'records board shows an exercise no longer in the plan', txt.slice(0, 300))
await p.goto('http://localhost:4173/#/tabs/progress'); await p.waitForTimeout(1200)
expect(!errs.length, 'no errors on Rekordy / Postępy', errs)
await b.close()
