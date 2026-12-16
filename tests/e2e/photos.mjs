// Progress photos: add front / side / back for a day (file picker), they stay on the phone (not in the backup),
// before / after comparison with weight from those days, full screen, delete; Postępy → Ciało card; English.
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await load(p, seed())
// a small PNG made in the page
const png = async color => Buffer.from(await p.evaluate(c => { const k = document.createElement('canvas'); k.width = 300; k.height = 400; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 300, 400); return k.toDataURL('image/png').split(',')[1] }, color), 'base64')
const put = async (pose, color) => { await p.locator(`input.picker[data-pose="${pose}"]`).setInputFiles({ name: pose + '.png', mimeType: 'image/png', buffer: await png(color) }); await p.waitForTimeout(900) }
await p.goto('http://localhost:4173/#/tabs/progress/photos'); await p.reload(); await p.waitForTimeout(1500)
{ const bb = await p.locator('.back:visible').evaluate(e => { const s = getComputedStyle(e); return s.backgroundColor + '|' + s.borderTopWidth }); if (!/rgba\(0, 0, 0, 0\)\|0px/.test(bb)) console.log('FAIL photos back button styled like Obwody (plain link)', bb) }
expect(await p.locator('.empty:visible').count(), 'empty page explains how to take comparable photos')
// day 1 (back-dated) with all three poses
await p.locator('.add-btn:visible').click(); await p.waitForTimeout(500)
await p.locator('.ed-date:visible').fill('2026-10-01')
await put('front', '#c33'); await put('side', '#3c3'); await put('back', '#33c')
expect(await p.locator('.slot img:visible').count() === 3, 'three photos shown in the editor', await p.locator('.slot img:visible').count())
await p.locator('.editor .primary-btn').click(); await p.waitForTimeout(600)
// day 2 = today, front only
await p.locator('.add-btn:visible').click(); await p.waitForTimeout(500)
await put('front', '#cc3')
await p.locator('.editor .primary-btn').click(); await p.waitForTimeout(800)
const store = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const st = r.result.transaction('keyval').objectStore('keyval'); const q = st.get('photos'); q.onsuccess = () => { const idx = q.result || {}; const k = st.getAllKeys(); k.onsuccess = () => res({ idx, blobs: k.result.filter(x => String(x).startsWith('ph:')).length }) } } }))
expect(Object.keys(store.idx).length === 2 && store.blobs === 4, 'two days, four photos stored on the phone', store)
expect(await p.locator('.day:visible').count() === 2, 'list shows both days')
// compare: front before / after
expect(await p.locator('.cmp .shot img:visible').count() === 2, 'before / after side by side (front)')
await p.locator('.cmp .seg3 button', { hasText: 'Bok' }).click(); await p.waitForTimeout(400)
expect(await p.locator('.cmp .shot.none:visible').count() === 1, 'side view: today has no side photo → "brak zdjęcia"')
await p.locator('.cmp .seg3 button', { hasText: 'Przód' }).click(); await p.waitForTimeout(300)
// full screen
await p.locator('.cmp .shot img').first().click(); await p.waitForTimeout(400)
expect(await p.locator('.full img:visible').count() && await p.locator('.full-bar [aria-label="Zapisz w Zdjęciach"]').count() === 1, 'full screen with "Zapisz w Zdjęciach"')
await p.locator('.full-bar button[aria-label="Zamknij"]').click(); await p.waitForTimeout(300)
// Postępy → Ciało card
await p.goto('http://localhost:4173/#/tabs/progress'); await p.reload(); await p.waitForTimeout(1200)
await p.locator('.ptabs button', { hasText: 'Ciało' }).click(); await p.waitForTimeout(800)
const card = p.locator('.phcard:visible')
expect(await card.count() && /2 dni/.test(await card.innerText()), 'Ciało: photos card with 2 days', await card.innerText().catch(() => ''))
await card.click(); await p.waitForTimeout(1200)
expect(/\/progress\/photos/.test(p.url()), 'card opens the photos page')
// delete today's day
await p.locator('.day:visible').first().click(); await p.waitForTimeout(500)
await p.locator('.editor .danger-btn').click(); await p.waitForTimeout(400)
await p.locator('.dlg-btn', { hasText: 'Usuń' }).click(); await p.waitForTimeout(800)
const left = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const st = r.result.transaction('keyval').objectStore('keyval'); const k = st.getAllKeys(); k.onsuccess = () => res(k.result.filter(x => String(x).startsWith('ph:')).length) } }))
expect(left === 3 && await p.locator('.day:visible').count() === 1, 'deleting a day removes its photos from the phone', left)
// password backup (Signal-style): everything incl. photos, locked; loads on a "new phone" only with the password
await p.locator('.back:visible').first().click().catch(() => {}); await p.waitForTimeout(800)
// Ionic 9.1 / vue-router 5.7: a typed-in hash right after an in-app "back" is turned back (users only navigate in-app);
// a reload first gives the jump a clean history
await p.reload(); await p.waitForTimeout(1200)
await p.goto('http://localhost:4173/#/settings/backup'); await p.waitForTimeout(800); await p.reload(); await p.waitForTimeout(1500)
const pass = async v => { await p.locator('.dlg-in:visible').fill(v); await p.locator('.dlg-btn:visible', { hasText: 'Dalej' }).click(); await p.waitForTimeout(400) }
await p.locator('.row:visible', { hasText: 'Kopia z hasłem' }).click(); await p.waitForTimeout(500)
expect((await p.locator('.dlg-in:visible').getAttribute('type')) === 'password', 'password field hides what you type')
await pass('silownia-2026')
const dl = p.waitForEvent('download', { timeout: 30000 })
await pass('silownia-2026')
const file = await (await dl).path()
const { readFileSync } = await import('node:fs'); const txt = readFileSync(file, 'utf8')
expect(txt.includes('inchup-vault') && !txt.includes('2026-10-01') && !txt.includes('Wyciskanie'), 'the file is locked: no dates or exercise names readable', txt.slice(0, 120))
const c2 = await b.newContext({ ...devices['iPhone 15'] }); await c2.addInitScript(() => localStorage.setItem('onboarded', '1'))
const q = await c2.newPage(); q.on('pageerror', e => errs.push(e.message))
await q.goto('http://localhost:4173/#/settings/backup'); await q.waitForTimeout(1500)
const inp = q.locator('input[type=file][accept*=inchup]')
await inp.setInputFiles(file); await q.waitForTimeout(1500)
await q.locator('.dlg-in:visible').fill('zle-haslo-123'); await q.locator('.dlg-btn:visible', { hasText: 'Dalej' }).click(); await q.waitForTimeout(6000)
const ph0 = await q.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const k = r.result.transaction('keyval').objectStore('keyval').getAllKeys(); k.onsuccess = () => res(k.result.filter(x => String(x).startsWith('ph:')).length) } }))
expect(ph0 === 0, 'wrong password: nothing loaded', ph0)
await inp.setInputFiles(file); await q.waitForTimeout(1500)
await q.locator('.dlg-in:visible').fill('silownia-2026'); await q.locator('.dlg-btn:visible', { hasText: 'Dalej' }).click(); await q.waitForTimeout(8000)
const got = await q.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const st = r.result.transaction('keyval').objectStore('keyval'); const k = st.getAllKeys(); k.onsuccess = () => res({ ph: k.result.filter(x => String(x).startsWith('ph:')).length, s: k.result.filter(x => String(x).startsWith('s:')).length }) } }))
expect(got.ph === 3 && got.s > 5, 'right password on a new phone: workouts and all 3 photos are back', got)
await c2.close()
await p.goto('http://localhost:4173/#/tabs/progress/photos'); await p.waitForTimeout(500)
// English
await p.evaluate(() => localStorage.setItem('lang', 'en')); await p.reload(); await p.waitForTimeout(1800)
expect(/Progress photos/.test(await p.locator('h1.t-large:visible').innerText()) && /Only on this phone/.test(await p.locator('.sub:visible').innerText()), 'English')
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs)
await b.close()
