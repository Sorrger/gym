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
await q.goto('http://localhost:4173/#/welcome'); await q.waitForTimeout(1200)
await q.locator('.opt', { hasText: 'English' }).click(); await q.waitForTimeout(2500)
expect((await q.locator('.q').innerText()).startsWith('Your nickname or name?'), 'first start: after picking English the questions are English', await q.locator('.q').innerText())
await q.locator('.skip').click(); await q.waitForTimeout(800)
const q2 = await q.locator('ion-content:visible').innerText()
expect(!/[ąćęłńóśźż]/i.test(q2) && /Male/.test(q2), 'first start: answers in English too', q2.slice(0, 160))
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs); await b.close()
