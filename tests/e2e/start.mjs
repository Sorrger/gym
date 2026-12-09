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
await b.close()
