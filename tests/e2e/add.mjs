import { putSessions, getSessions } from './seed.mjs'
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
const S = {}
const mk = (id, date, day, key) => { const st = new Date(date + 'T18:00:00').getTime(); S[id] = { id, date, day, ex: { [key]: [{ w: 60, r: 8, d: true }, { w: 60, r: 8, d: true }, { w: 60, r: 7, d: true }] }, started: st, finished: true, updated: st + 3600e3 } }
mk('a', '2026-11-10', 0, 'Wyciskanie sztangi na ławce płaskiej')
const b = await launch()
const cx = await b.newContext({ ...devices['iPhone 15'] }); await cx.clock.install({ time: new Date('2026-11-21T12:00:00') }); await cx.addInitScript(() => localStorage.setItem('onboarded', '1')); const p = await cx.newPage(); const errs = []
p.on('pageerror', e => errs.push(e.message))
await p.goto('http://localhost:4173/#/tabs/home'); await p.waitForTimeout(1200)
await putSessions(p, S)
await p.reload(); await p.waitForTimeout(1500)
const n = () => getSessions(p).then(R => (Object.values(R).map(s => s.date + ':' + s.day + (s.manual ? 'M' : '') + (s.offApp ? 'O' : '') + ':' + Object.values(s.ex).flat().filter(x => x.d).length)))

await p.goto('http://localhost:4173/#/tabs/train'); await p.waitForTimeout(1200); await p.locator('.row:visible', { hasText: 'Dodaj zrobiony trening' }).click(); await p.waitForTimeout(600)
{ const ch = await p.locator('.dlg-chip').allInnerTexts(); expect(ch.includes('Push') && ch.some(c => /Dziś/.test(c)) && ch.some(c => /20\.11/.test(c)), 'add-done dialog: trainings + last 7 days', ch) }
await p.locator('.dlg-chip:has-text("Push")').click(); await p.locator('.dlg-chip:has-text("20.11")').click()
await p.locator('.dlg-btn:has-text("Wpisz serie")').click(); await p.waitForTimeout(1500)
expect(/\/workout\//.test(p.url()) && /Odhacz zrobione serie/.test(await p.locator('.edit-chip:visible').textContent()), 'opens the past workout in edit mode')
// leave without ticking → dropped
await p.locator('.tb-finish:visible').click(); await p.waitForTimeout(1200)
expect(JSON.stringify(await n()) === JSON.stringify(['2026-11-10:0:3']), 'left without ticking → the empty past workout is dropped', await n())
// again, tick a set
await p.goto('http://localhost:4173/#/tabs/train'); await p.waitForTimeout(1200); await p.locator('.row:visible', { hasText: 'Dodaj zrobiony trening' }).click(); await p.waitForTimeout(600)
await p.locator('.dlg-chip:has-text("Push")').click(); await p.locator('.dlg-chip:has-text("20.11")').click()
await p.locator('.dlg-btn:has-text("Wpisz serie")').click(); await p.waitForTimeout(1500)
const tick = p.locator('button.check:visible').first()

await tick.click(); await p.waitForTimeout(800)
await p.locator('.tb-finish:visible').click(); await p.waitForTimeout(1200)
{ const after = await n(); const wk = await p.goto('http://localhost:4173/#/tabs/home').then(() => p.reload()).then(() => p.waitForTimeout(1300)).then(() => p.locator('.t-foot:visible').first().textContent())
  expect(after.includes('2026-11-20:0M:1'), 'one ticked set → the past workout is kept (20.11, 1 set)', after); expect(/1 trening/.test(wk), 'it counts in this week', wk) }
await p.goto('http://localhost:4173/#/tabs/history'); await p.waitForTimeout(1500)
expect(await p.locator('.ht .late:visible', { hasText: 'Dopisany' }).count(), 'typed-in-later workout tagged in history')
// mark only
await p.goto('http://localhost:4173/#/tabs/train'); await p.waitForTimeout(1200); await p.locator('.row:visible', { hasText: 'Dodaj zrobiony trening' }).click(); await p.waitForTimeout(600); await p.locator('.dlg-chip:has-text("Pull")').click(); await p.locator('.dlg-btn:has-text("Bez serii")').click(); await p.waitForTimeout(800)
expect((await n()).includes('2026-11-17:1O:0'), 'mark without sets → off-app mark on Pull’s day', await n())
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs); await p.goto('http://localhost:4173/#/tabs/history'); await p.waitForTimeout(1500)
await p.locator('.ht .late:visible').first().click(); await p.waitForTimeout(1200)
expect(!(await p.locator('.sh-share:visible, .btn.share:visible').count()) && await p.locator('.share-msg:visible', { hasText: 'na żywo' }).count(), 'a workout typed in later cannot be shared')
await b.close()
