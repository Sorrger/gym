import { launch } from './tests/e2e/lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './tests/e2e/seed.mjs'
const b = await launch()
for (const dark of [0, 1]) {
  const ctx = await b.newContext({ ...devices['iPhone SE'] })
  await ctx.addInitScript(d => { localStorage.setItem('onboarded', '1'); if (d) localStorage.setItem('look', JSON.stringify({ mode: 'dark', style: 'classic', accent: 'violet' })) }, dark)
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
  await load(p, seed())
  await p.goto('http://localhost:4173/#/tabs/history'); await p.reload(); await p.waitForTimeout(1500)
  await p.locator('.chev-btn, button[aria-label*="Poprzedni"], .cal-nav button').first().click().catch(() => {}); await p.waitForTimeout(600)
  await p.locator('.hist-list').scrollIntoViewIfNeeded().catch(() => {})
  await p.screenshot({ path: `/tmp/shots/hist${dark}.png` })
  console.log('errs', errs); await ctx.close()
}
await b.close()
