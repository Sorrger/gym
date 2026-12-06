// Photo lock (Face ID / Touch ID / code through WebAuthn, virtual authenticator here): turn on, photos blurred after
// a reload (page + Postępy → Ciało tile), unlock, off needs a check too. Plus Postępy: period picked from the subtitle.
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
const cdp = await ctx.newCDPSession(p)
await cdp.send('WebAuthn.enable')
const { authenticatorId: aid } = await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } })
await load(p, seed())
const png = async c => Buffer.from(await p.evaluate(c => { const k = document.createElement('canvas'); k.width = 300; k.height = 400; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 300, 400); return k.toDataURL('image/png').split(',')[1] }, c), 'base64')
await p.goto('http://localhost:4173/#/tabs/progress/photos'); await p.reload(); await p.waitForTimeout(1500)
await p.locator('.add-btn:visible').click(); await p.waitForTimeout(400)
await p.locator('input.picker[data-pose="front"]').setInputFiles({ name: 'f.png', mimeType: 'image/png', buffer: await png('#c33') }); await p.waitForTimeout(900)
await p.locator('.editor .primary-btn').click(); await p.waitForTimeout(600)

// on
const row = p.locator('.lk-row .sw-row')
expect(await row.count(), 'lock switch on the photos page (phone can do it)')
await row.click(); await p.waitForTimeout(800)
expect(await p.locator('.locked:visible').count() && !(await p.locator('img:visible').count()), 'turned on → locked straight away (no restart needed)')
// face not recognised: opening the page tries by itself, stays locked, no error shown
await cdp.send('WebAuthn.setUserVerified', { authenticatorId: aid, isUserVerified: false })
await p.reload(); await p.waitForTimeout(1500)
expect(!(await p.locator('.lk-err:visible').count()), 'quiet try on open: no error text')
expect(await p.locator('.locked:visible').count() && !(await p.locator('.days:visible, img:visible').count()), 'after reload: locked card, no photos', await p.locator('img:visible').count())
await p.evaluate(() => { sessionStorage.setItem('ptab', 'body'); sessionStorage.setItem('btab', 'shape') })
await p.goto('http://localhost:4173/#/tabs/progress'); await p.reload(); await p.waitForTimeout(1500)
expect(await p.locator('.ph-row.blur:visible .ph-lock, .ph-row.blur:visible ion-icon').count() && !(await p.locator('.phcard img').count()), 'Ciało tile: blurred, no thumbnails')
// unlock
await p.goto('http://localhost:4173/#/tabs/progress/photos'); await p.reload(); await p.waitForTimeout(1500)
await cdp.send('WebAuthn.setUserVerified', { authenticatorId: aid, isUserVerified: true })
await p.locator('.lk-go').click(); await p.waitForTimeout(1200)
expect(!(await p.locator('.locked:visible').count()) && await p.locator('.days img:visible').count() > 0, 'unlocked → photos back')
// off
await row.click(); await p.waitForTimeout(800)
expect(await row.getAttribute('aria-checked') === 'false', 'lock turned off')
await p.reload(); await p.waitForTimeout(1500)
expect(!(await p.locator('.locked:visible').count()), 'off → no lock after reload')
// on again, then opening the page unlocks by itself (Face ID straight away, no button)
await row.click(); await p.waitForTimeout(800)
await p.reload(); await p.waitForTimeout(2000)
expect(!(await p.locator('.locked:visible').count()) && await p.locator('.days img:visible').count() > 0, 'opening the page asks for Face ID by itself')
await row.click(); await p.waitForTimeout(800)

// Postępy: no second switch row; the subtitle picks the period
await p.evaluate(() => sessionStorage.setItem('ptab', 'all'))
await p.goto('http://localhost:4173/#/tabs/progress'); await p.reload(); await p.waitForTimeout(1500)
expect(!(await p.locator('ion-segment:visible').count()), 'no period switch row')
await p.locator('.per:visible').click(); await p.waitForTimeout(400)
await p.locator('.dlg button', { hasText: 'Ostatnie 4 tygodnie' }).click(); await p.waitForTimeout(500)
expect(/Ostatnie 4 tygodnie/.test(await p.locator('.per:visible').innerText()), 'period changed from the subtitle')
const rb = await p.locator('.rep').last().boundingBox()
expect(rb && rb.x + rb.width <= 393, 'report tiles fit the screen', rb)
expect(!errs.length, 'no page errors', errs)
await b.close()
