// Personal badges: Start tile (next step) + this month's challenge picker, Profil card → Odznaki page with ladders and
// steps, exercise page best set, English.
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await load(p, seed())
await p.goto('http://localhost:4173/#/tabs/home'); await p.reload(); await p.waitForTimeout(1600)
expect(await p.locator('.b-tile:visible').count() === 1 && /jeszcze|zdobytych/.test(await p.locator('.b-tile').innerText()), 'Start: badge tile with the next step', await p.locator('.b-tile').innerText().catch(() => ''))
expect(await p.locator('.home-chal .lv-b:visible').count() === 3, 'Start: pick this month\'s challenge (3 levels)')
const lv = await p.locator('.home-chal .lv-b').nth(1).innerText()
await p.locator('.home-chal .lv-b').nth(1).click(); await p.waitForTimeout(600)
expect(!(await p.locator('.home-chal:visible').count()), 'level picked → the card leaves Start', lv)
const ch = JSON.parse(await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const g = r.result.transaction('keyval').objectStore('keyval').get('profile'); g.onsuccess = () => res(JSON.stringify(g.result.prefs.challenges)) } })))
expect(Object.values(ch).some(c => c.lvl === 'normal' && c.target > 0), 'challenge saved with the account', ch)
// Profil → Odznaki
await p.goto('http://localhost:4173/#/tabs/profile'); await p.reload(); await p.waitForTimeout(1400)
expect(await p.locator('.badges-card:visible').count() === 1, 'Profil: badges card')
await p.locator('.badges-card').click(); await p.waitForTimeout(1300)
expect(/\/tabs\/profile\/badges/.test(p.url()) && await p.locator('.lad:visible').count() >= 9, 'Odznaki page lists the ladders', await p.locator('.lad:visible').count())
expect(await p.locator('.chal:visible').count() === 1 && /z \d+ treningów/.test(await p.locator('.chal').innerText()), 'Odznaki: this month\'s challenge progress')
expect(/Następny|Najbliżej|Wszystkie/.test(await p.locator('.l-workouts').innerText()), 'every ladder shows its next step')
await p.locator('.l-workouts').click(); await p.waitForTimeout(300)
expect(await p.locator('.l-workouts .tier').count() === 7, 'tap a ladder → all 7 steps')
// exercise page: best set
await p.locator('.back:visible').click(); await p.waitForTimeout(900); await p.reload(); await p.waitForTimeout(1200) // Ionic 9.1: a typed-in hash right after an in-app back is turned back – reload first
await p.goto('http://localhost:4173/#/exercise/0/0'); await p.reload(); await p.waitForTimeout(1500)
expect(await p.locator('.best-set:visible').count() === 1 && /kg/.test(await p.locator('.best-set').innerText()), 'exercise page: best set')
// strength level (flat barbell bench, 80 kg × 8 ≈ 101 kg max): asks for body weight, then 1,26× at 80 kg = Średniozaawansowany
expect(/Zapisz wagę ciała/.test(await p.locator('.lvl-card:visible').innerText().catch(() => '')), 'exercise page: strength level asks for body weight first')
await p.evaluate(d => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const tx = r.result.transaction('keyval', 'readwrite'); tx.objectStore('keyval').put({ [d]: { kg: 80, t: Date.now() } }, 'weights'); tx.oncomplete = res } }), new Date().toISOString().slice(0, 10))
await p.reload(); await p.waitForTimeout(1500)
{ const lv = await p.locator('.lvl-card:visible').innerText().catch(() => '')
  expect(/Średniozaawansowany/.test(lv) && /1,2\d× masy ciała/.test(lv) && /Do poziomu „Zaawansowany”: \+19 kg/.test(lv), 'exercise page: strength level from the max and body weight', lv) }
// English
await p.evaluate(() => localStorage.setItem('lang', 'en'))
await p.goto('http://localhost:4173/#/tabs/profile/badges'); await p.reload(); await p.waitForTimeout(1800)
{ const st = await p.locator('.big-head .back:visible').evaluate(e => { const s = getComputedStyle(e); return s.fontSize + '|' + s.color + '|' + (s.backgroundColor) })
  const ref = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent'))
  expect(st.startsWith('17px|') && /rgba\(0, 0, 0, 0\)$/.test(st), 'badges: the "‹ Profil" link looks like on every other sub-page (17 px, accent, no box)', st + ' ' + ref) }
const en = await p.locator('ion-content:visible').last().innerText()
expect(/Badges/.test(en) && /Consistency/.test(en) && !/Regularność|Następny|treningów/.test(en), 'badges page in English', en.slice(0, 300))
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs)
await b.close()
