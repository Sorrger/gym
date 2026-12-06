import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
// fresh phone: interview
const c1 = await b.newContext({ ...devices['iPhone 15'], fresh: true }); const q = await c1.newPage(); const errs = []; q.on('pageerror', e => errs.push(e.message))
await q.goto('http://localhost:4173/#/tabs/home'); await q.waitForTimeout(1500); expect(/\/welcome/.test(q.url()), 'empty phone → first-start screen', q.url())
const opt = async t => { await q.locator('.opt', { hasText: t }).first().click(); await q.waitForTimeout(800) }
await q.waitForTimeout(600); await opt('Polski')
await q.locator('.inp input').fill('Kuba'); await q.locator('.go').click(); await q.waitForTimeout(800)
expect(await q.locator('.note', { hasText: 'Miło mi, Kuba!' }).count() === 1, 'the app greets by name')
await opt('Wszystko jedno'); await opt('Masa'); await opt('Kilogramy')
expect(await q.locator('.opt.tog').count() >= 6, 'features to pick', await q.locator('.opt.tog').count())
await q.locator('.opt.tog', { hasText: 'Waga i sylwetka' }).click()
expect(await q.locator('.opt.tog[aria-pressed="false"]', { hasText: 'Talerze na stronę' }).count() === 1, 'plates off by default')
await q.locator('.opt.tog', { hasText: 'Talerze na stronę' }).click(); await q.locator('.go').click(); await q.waitForTimeout(800)
expect(await q.locator('.plates .pp:visible').count(), 'plates on → plate picker as the next question')
await q.locator('.pp-c', { hasText: /^15 kg$/ }).click(); await q.locator('.go').click(); await q.waitForTimeout(800)
expect(!(await q.locator('.inp input').count()) && await q.locator('.given b', { hasText: 'Masa' }).count() === 1, 'weight switched off → no weight question; answers gather at the bottom')
await q.locator('.undo').click(); await q.waitForTimeout(800)
expect(await q.locator('.plates .pp:visible').count() === 1, 'Cofnij takes the last answer back')
await q.locator('.go').click(); await q.waitForTimeout(800)
await opt('Ułożę własny'); await q.locator('.go.start').click(); await q.waitForTimeout(1800)
expect(/\/plans/.test(q.url()), 'own plan → the plan editor', q.url())
await q.goto('http://localhost:4173/#/tabs/home'); await q.waitForTimeout(1500)
expect(!(await q.locator('.w-tile').count()) && await q.locator('.home-stats', { hasText: 'Rekordy' }).count(), 'Start without the weight tile, records tile instead')
{ const pr = JSON.parse(await q.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const g = r.result.transaction('keyval').objectStore('keyval').get('profile'); g.onsuccess = () => res(JSON.stringify(g.result.prefs)) } })))
  expect(pr.plates === true && pr.weightOn === false && pr.measuresOn === false && pr.photosOn === false, 'interview choices saved (plates on, weight off)', { plates: pr.plates, weightOn: pr.weightOn }) }
await q.goto('http://localhost:4173/#/tabs/profile'); await q.reload(); await q.waitForTimeout(1200); expect(!(await q.locator('.row:visible', { hasText: 'Waga' }).count()), 'no weight row on the profile')
// seeded: banner tap + trening tab add row
const c2 = await b.newContext({ ...devices['iPhone 15'] }); await c2.addInitScript(() => localStorage.setItem('onboarded', '1')); const p = await c2.newPage(); p.on('pageerror', e => errs.push(e.message))
await load(p, seed())

await p.locator('.banner').click(); await p.waitForTimeout(1200); expect(/\/plan\/\d/.test(p.url()), 'banner opens the plan preview', p.url())
await p.goto('http://localhost:4173/#/tabs/train'); await p.reload(); await p.waitForTimeout(1300)
await p.locator('.row:visible', { hasText: 'Dodaj zrobiony trening' }).click(); await p.waitForTimeout(600); expect(/Dodaj zrobiony trening/.test(await p.locator('.dlg:visible h2, .dlg:visible b').first().innerText().catch(() => '')), 'add-done dialog opens from the Trening tab')
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs); await b.close()
