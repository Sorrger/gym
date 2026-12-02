import { launch } from './tests/e2e/lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './tests/e2e/seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone SE'], fresh: true })
const p = await ctx.newPage()
await p.goto('http://localhost:4173/#/tabs/home'); await p.waitForTimeout(1500)
await p.locator('.big').first().click(); await p.waitForTimeout(500); await p.locator('.next').click(); await p.waitForTimeout(700)
await p.screenshot({ path: '/tmp/shots/wel-goal.png' })
const c2 = await b.newContext({ ...devices['iPhone 15'] }); await c2.addInitScript(() => localStorage.setItem('onboarded', '1'))
const q = await c2.newPage(); await load(q, seed()); await q.goto('http://localhost:4173/#/weight'); await q.reload(); await q.waitForTimeout(1800)
await q.locator('.wpanel:visible button.goal').scrollIntoViewIfNeeded(); await q.screenshot({ path: '/tmp/shots/w-goal.png' })
await q.locator('.wpanel:visible button.goal').click(); await q.waitForTimeout(600); await q.screenshot({ path: '/tmp/shots/w-goal-dlg.png' })
await b.close()
