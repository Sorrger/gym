// Own-risk terms: an existing user is asked once to accept the changed Regulamin; the accepted version is stored.
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => { localStorage.setItem('onboarded', '1'); localStorage.setItem('e2eTerms', '1') })
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await load(p, seed()); await p.waitForTimeout(3000)
expect(await p.locator('.dlg:has-text("Zmiany w regulaminie")').count(), 'changed terms → asked to accept')
await p.locator('.dlg-btn:has-text("Akceptuję")').click(); await p.waitForTimeout(300)
const ok = await p.evaluate(() => JSON.parse(localStorage.getItem('termsOk') || 'null'))
expect(ok && /^\d{4}-\d\d-\d\d$/.test(ok.v) && ok.at > 0, 'accepted version stored', ok)
await p.reload(); await p.waitForTimeout(3500)
expect(!(await p.locator('.dlg:has-text("Zmiany w regulaminie")').count()), 'asked only once')
await p.goto('http://localhost:4173/#/legal/terms'); await p.waitForTimeout(1200)
const txt = await p.locator('ion-content:visible').last().innerText()
expect(/Ryzyko treningu/.test(txt) && /Na własne ryzyko/.test(txt) && /Rozdzielność/.test(txt), 'terms show the own-risk parts')
expect(!errs.length, 'no page errors', errs)
await b.close()
