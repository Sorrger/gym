import { launch } from './tests/e2e/lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './tests/e2e/seed.mjs'
import fs from 'fs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await load(p, seed())
for (const [kind, key] of [['y', '2026'], ['m', '2026-11']]) {
  await p.goto(`http://localhost:4173/#/tabs/progress/report/${kind}/${key}`); await p.reload(); await p.waitForTimeout(1600)
  await p.locator('button:has-text("Obrazek na story"):visible').click(); await p.waitForTimeout(4000)
  if (kind === 'y') { await p.locator('.ss-check').first().click(); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/shots/sheet.png' }) }
  const srcs = await p.locator('.ss-pic img').evaluateAll(a => a.map(i => i.src))
  for (let i = 0; i < srcs.length; i++) {
    const png = await p.evaluate(async s => { const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = 540; c.height = 960; c.getContext('2d').drawImage(i, 0, 0, 540, 960); return c.toDataURL('image/png') }, srcs[i])
    fs.writeFileSync(`/tmp/shots/sl-${kind}${i}.png`, Buffer.from(png.split(',')[1], 'base64'))
  }
  await p.locator('.ss-x').click(); await p.waitForTimeout(500)
}
console.log('errs', errs); await b.close()
