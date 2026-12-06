import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => { localStorage.setItem('lang', 'en') })
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await load(p, seed())
for (const h of ['/tabs/home', '/tabs/progress', '/plan/1', '/settings']) { await p.goto('http://localhost:4173/#' + h); await p.reload(); await p.waitForTimeout(1300); const txt = (await p.locator('ion-content:visible').first().innerText()).replace(/\s+/g, ' ')
  // UI words only (exercise names stay Polish on purpose)
  const left = txt.match(/\b(Ten tydzień|Seria|Postępy|Ustawienia|Zobacz i zacznij|tygodni|treningów|Rozpocznij|Wygląd|Ostatnio|Przegląd|Ciało|Siła od startu|Zapisano)\b/g)
  expect(!left, 'English UI on ' + h, left) }
await p.locator('.go:visible').count()
const c2 = await b.newContext({ ...devices['iPhone 15'], fresh: true }); const q = await c2.newPage(); q.on('pageerror', e => errs.push(e.message))
await q.goto('http://localhost:4173/#/tabs/home'); await q.waitForTimeout(1500); expect(/\/welcome/.test(q.url()), 'a new phone opens the first-start screen', q.url())
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs); await b.close()
