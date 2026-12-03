import { launch } from './tests/e2e/lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './tests/e2e/seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); await load(p, seed())
await p.goto('http://localhost:4173/#/tabs/home'); await p.reload(); await p.waitForTimeout(1500)
await p.locator('.sc-pause:visible').click(); await p.waitForTimeout(800)
console.log(await p.locator('.ps-day').evaluateAll(a => a.slice(0, 4).map(x => x.dataset.d)), await p.locator('.ps-mon b').innerText())
await p.locator('.ps-mon button').first().click(); await p.waitForTimeout(400)
console.log(await p.locator('.ps-day').evaluateAll(a => a.slice(20, 30).map(x => x.dataset.d + (x.disabled ? 'x' : ''))))
await p.locator('.ps-day[data-d="2026-11-28"]').click(); await p.locator('.ps-mon button').last().click(); await p.waitForTimeout(300); await p.locator('.ps-day[data-d="2026-12-02"]').click()
await p.screenshot({ path: '/tmp/shots/ps.png' }); await b.close()
