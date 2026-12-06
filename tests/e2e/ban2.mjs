import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
// fresh phone: interview
const c1 = await b.newContext({ ...devices['iPhone 15'], fresh: true }); const q = await c1.newPage(); const errs = []; q.on('pageerror', e => errs.push(e.message))
await q.goto('http://localhost:4173/#/tabs/home'); await q.waitForTimeout(1500); expect(/\/welcome/.test(q.url()), 'empty phone → first-start screen', q.url())
await q.locator('.big').first().click(); await q.waitForTimeout(500)
expect(await q.locator('.int').count() >= 6, 'interview lists the options', await q.locator('.int').count())
await q.locator('.int', { hasText: 'Waga i sylwetka' }).click()
expect(await q.locator('.int[aria-checked="false"]', { hasText: 'Talerze na stronę' }).count() === 1 && !(await q.locator('.pp').count()), 'plates off by default, picker hidden')
await q.locator('.int', { hasText: 'Talerze na stronę' }).click(); await q.waitForTimeout(200)
expect(await q.locator('.pp:visible').count(), 'plate picker shown after switching plates on')
await q.locator('.pp-c', { hasText: /^15 kg$/ }).click()
await q.locator('.next').click(); await q.waitForTimeout(400)
expect(!(await q.locator('.fld input[inputmode="decimal"]').count()), 'weight switched off → no weight fields on the account step')
await q.locator('.fld input').first().fill('Kuba'); await q.locator('.next').click(); await q.waitForTimeout(300); await q.locator('.next').click(); await q.waitForTimeout(300); await q.locator('.next').click(); await q.waitForTimeout(3500)
expect(/\/tabs\/home/.test(q.url()) && !(await q.locator('.w-tile').count()) && await q.locator('.home-stats', { hasText: 'Rekordy' }).count(), 'Start without the weight tile, records tile instead')
{ const pr = JSON.parse(await q.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const g = r.result.transaction('keyval').objectStore('keyval').get('profile'); g.onsuccess = () => res(JSON.stringify(g.result.prefs)) } })))
  expect(pr.plates === true && pr.weightOn === false, 'interview choices saved (plates on, weight off)', { plates: pr.plates, weightOn: pr.weightOn }) }
await q.goto('http://localhost:4173/#/tabs/profile'); await q.reload(); await q.waitForTimeout(1200); expect(!(await q.locator('.row:visible', { hasText: 'Waga' }).count()), 'no weight row on the profile')
// seeded: banner tap + trening tab add row
const c2 = await b.newContext({ ...devices['iPhone 15'] }); await c2.addInitScript(() => localStorage.setItem('onboarded', '1')); const p = await c2.newPage(); p.on('pageerror', e => errs.push(e.message))
await load(p, seed())

await p.locator('.banner').click(); await p.waitForTimeout(1200); expect(/\/plan\/\d/.test(p.url()), 'banner opens the plan preview', p.url())
await p.goto('http://localhost:4173/#/tabs/train'); await p.reload(); await p.waitForTimeout(1300)
await p.locator('.row:visible', { hasText: 'Dodaj zrobiony trening' }).click(); await p.waitForTimeout(600); expect(/Dodaj zrobiony trening/.test(await p.locator('.dlg:visible h2, .dlg:visible b').first().innerText().catch(() => '')), 'add-done dialog opens from the Trening tab')
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs); await b.close()
