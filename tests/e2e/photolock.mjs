// Photo lock: PIN (own keypad) + optional face / finger (WebAuthn, virtual authenticator here): set up, locked at once,
// wrong / right PIN, face unlock by itself on open, Ciało tile blurred, off from Settings needs the PIN. Plus Postępy: period picked from the subtitle.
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

// on: PIN 0427 twice, PIN only
const row = p.locator('.lk-row .sw-row').first()
const pin = async (code, scope = '.ls') => { for (const d of code) await p.locator(scope + ' .key', { hasText: new RegExp('^' + d + '$') }).click(); await p.waitForTimeout(700) }
expect(await row.count(), 'lock switch on the photos page')
await row.click(); await p.waitForTimeout(400)
expect(/Ustaw PIN/.test(await p.locator('.ls').innerText()), 'setup sheet asks for a PIN')
await pin('0427'); await pin('9999')
expect(/różnią/.test(await p.locator('.ls').innerText()), 'different repeat → set again')
await pin('0427'); await pin('0427')
expect(/twarzą albo odciskiem/.test(await p.locator('.ls').innerText()), 'phone can → asks about face / fingerprint')
await p.locator('.ls button', { hasText: 'Tylko PIN' }).click(); await p.waitForTimeout(900)
expect(!(await p.locator('.ls').count()) && await p.locator('.locked:visible').count() && !(await p.locator('img:visible').count()), 'turned on → locked straight away, no photos')
expect(!(await p.locator('.locked .key.fn[aria-label="Twarz lub odcisk"]').count()), 'PIN only → no face key')
await pin('1111', '.locked')
expect(/Zły PIN/.test(await p.locator('.locked').innerText()), 'wrong PIN → message')
await pin('0427', '.locked')
expect(!(await p.locator('.locked:visible').count()) && await p.locator('.days img:visible').count() > 0, 'right PIN → photos back')
// off while unlocked: straight away
await row.click(); await p.waitForTimeout(500)
expect(!(await p.locator('.ls').count()) && await row.getAttribute('aria-checked') === 'false', 'unlocked → off without asking again')
// on again with face / fingerprint
await row.click(); await p.waitForTimeout(400)
await pin('2580'); await pin('2580')
await p.locator('.ls button', { hasText: 'Tak, dodaj' }).click(); await p.waitForTimeout(1500)
expect(await p.locator('.locked .key.fn[aria-label="Twarz lub odcisk"]').count(), 'face key on the PIN pad')
{ const k = await p.locator('.locked .key.bio').boundingBox(), t = await p.locator('ion-tab-bar').boundingBox(); expect(k && t && k.y + k.height <= t.y, 'face key visible above the tab bar without scrolling', [k, t]) }
await p.reload(); await p.waitForTimeout(2000)
expect(!(await p.locator('.locked:visible').count()) && await p.locator('.days img:visible').count() > 0, 'opening the page asks for the face by itself')
// face not recognised: stays locked, PIN still works
await cdp.send('WebAuthn.setUserVerified', { authenticatorId: aid, isUserVerified: false })
await p.reload(); await p.waitForTimeout(2000)
expect(await p.locator('.locked:visible').count() && !(await p.locator('.lk-err:visible, .pin-err:visible').filter({ hasText: /\S/ }).count()), 'face refused quietly → locked, PIN pad, no error')
await p.evaluate(() => { sessionStorage.setItem('ptab', 'body'); sessionStorage.setItem('btab', 'shape') })
await p.goto('http://localhost:4173/#/tabs/progress'); await p.reload(); await p.waitForTimeout(1500)
expect(await p.locator('.ph-row.blur:visible .ph-lock').count() && !(await p.locator('.phcard img').count()), 'Ciało tile: blurred, no thumbnails')
// Settings: off while locked → PIN first
await p.goto('http://localhost:4173/#/settings/features'); await p.reload(); await p.waitForTimeout(1500)
const srow = p.locator('.sw-row', { hasText: 'Blokada zdjęć' }).first()
if (await srow.count()) {
  await srow.click(); await p.waitForTimeout(400)
  expect(/Wpisz PIN/.test(await p.locator('.ls').innerText()), 'Settings: turning off asks for the PIN')
  await pin('2580')
  expect(!(await p.locator('.ls').count()) && await srow.getAttribute('aria-checked') === 'false', 'right PIN → off')
} else expect(false, 'lock switch in Settings → Funkcje', p.url())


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
