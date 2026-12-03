import { launch } from './tests/e2e/lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './tests/e2e/seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); await load(p, seed())
await p.goto('http://localhost:4173/#/tabs/home'); await p.reload(); await p.waitForTimeout(1500)
await p.locator('.shortcuts').scrollIntoViewIfNeeded(); await p.waitForTimeout(300)
await p.screenshot({ path: '/tmp/shots/home-sc.png' }); await b.close()
