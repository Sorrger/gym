// Start for a brand-new user (no workouts yet): nothing "missed", no "Pomiń", the month challenge comes from the
// plan for the days left (not "your best month"), no page errors; the clock is pinned to a Wednesday.
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] })
await ctx.clock.install({ time: new Date('2026-12-09T10:00:00') })
await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await p.goto('http://localhost:4173/#/tabs/home'); await p.waitForTimeout(2000)
const pill = await p.locator('.b-pill:visible').innerText()
expect(pill !== 'Zaległy' && !(await p.locator('.skip-row:visible').count()), 'new user: no "Zaległy" and no "Pomiń" on day one', pill)
const chal = await p.locator('.home-chal:visible').innerText().catch(() => '')
expect(/planu na resztę miesiąca/.test(chal) && !/najlepszym miesiącu/.test(chal), 'new user: challenge from the plan for the rest of the month', chal.slice(0, 200))
const nums = [...chal.matchAll(/(\d+) trening/g)].map(m => +m[1])
expect(nums.length === 3 && nums[1] <= 14, 'new user: "as usual" fits 23 days of a 4-day plan (≈13), not a whole month (16)', nums)
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs)
// weekly summary on a Monday (clock = the Monday whose "last week" holds seeded workouts)
{ const { seed, load } = await import('./seed.mjs')
  const now = new Date(), mon = new Date(now); mon.setHours(9, 0, 0, 0)
  if (mon.getDay() !== 1) mon.setDate(mon.getDate() + ((8 - mon.getDay()) % 7 || 7))
  const c2 = await b.newContext({ ...devices['iPhone 15'] }); await c2.clock.install({ time: mon })
  const q = await c2.newPage(); q.on('pageerror', e => errs.push(e.message))
  await load(q, seed()); await q.waitForTimeout(800)
  const card = await q.locator('.wk-card:visible').innerText().catch(() => '')
  expect(/Twój tydzień/.test(card) && /trening/.test(card) && /seri/.test(card), 'Monday: last week in short on Start', card)
  await q.locator('.wk-card .rc-x').click(); await q.waitForTimeout(300); await q.reload(); await q.waitForTimeout(1500)
  expect(!(await q.locator('.wk-card:visible').count()), '× hides it until next week')
  await c2.close() }
// Safari outside the Home Screen: Start says to add the app (Safari may wipe a site's data after 7 days); tap hides it
{ const c3 = await b.newContext({ ...devices['iPhone 15'], a2hs: true }); const q = await c3.newPage()
  await q.goto('http://localhost:4173/#/tabs/home'); await q.waitForTimeout(2000)
  const hint = await q.locator('.a2hs:visible').innerText().catch(() => '')
  expect(/ekranu początkowego/.test(hint), 'Safari tab: "add to Home Screen" hint on Start', hint)
  await q.locator('.a2hs').click(); await q.waitForTimeout(300); await q.reload(); await q.waitForTimeout(1500)
  expect(!(await q.locator('.a2hs:visible').count()), 'the hint hides on tap (and stays hidden)')
  await c3.close() }
await b.close()
