import { launch } from './tests/e2e/lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './tests/e2e/seed.mjs'
const b = await launch()
const dark = process.env.DARK === '1'
const ctx = await b.newContext({ ...devices['iPhone 15'], colorScheme: dark ? 'dark' : 'light' })
await ctx.addInitScript(d => { localStorage.setItem('onboarded', '1'); if (d) localStorage.setItem('look', JSON.stringify({ mode: 'dark', style: 'classic', accent: 'violet' })) }, dark)
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await load(p, seed())
const shot = async (h, name, prep) => {
  await p.goto('http://localhost:4173/#' + h); await p.reload(); await p.waitForTimeout(1600)
  if (prep) await prep()
  const c = p.locator('ion-content:visible').last()
  const H = await c.evaluate(e => e.shadowRoot?.querySelector('.inner-scroll')?.scrollHeight || 2000)
  await p.setViewportSize({ width: 393, height: Math.min(H + 100, 4000) }); await p.waitForTimeout(500)
  await p.screenshot({ path: `/tmp/shots/r-${name}${dark ? '-d' : ''}.png` })
  await p.setViewportSize({ width: 393, height: 852 })
}
await shot('/settings/gear', 'gear', async () => { await p.locator('.sw-row:visible', { hasText: 'Dopasuj' }).click(); await p.waitForTimeout(500); await p.locator('.gym-c.add').click(); await p.waitForTimeout(400); await p.locator('.dlg input').fill('Dom'); await p.locator('.dlg-btn', { hasText: 'Dodaj' }).click(); await p.waitForTimeout(600) })
await shot('/settings/features', 'features')
await shot('/settings/look', 'look')
await shot('/tabs/progress/report/m/2026-11', 'report')
await shot('/tabs/profile', 'profile')
await shot('/profile/edit', 'edit')
await shot('/settings', 'menu')
await shot('/settings/training', 'training')
console.log('errs', errs); await b.close()
