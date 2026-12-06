import { putSessions } from './seed.mjs'
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
const S = {}
const mk = (id, date, day, ex) => { const st = new Date(date + 'T18:00:00').getTime(); S[id] = { id, date, day, ex, started: st, finished: true, updated: st + 3600e3 } }
mk('a', '2026-11-13', 3, { 'Rozpiętki na maszynie (butterfly)': [50, 50, 50].map(w => ({ w, r: 12, d: true })) })
mk('b', '2026-11-16', 0, { 'Rozpiętki na bramie z dołu do góry': [10, 10, 10].map(w => ({ w, r: 15, d: true })) })
const b = await launch()
const p = await (await b.newContext({ ...devices['iPhone 15'] })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await p.goto('http://localhost:4173/#/tabs/home'); await p.waitForTimeout(1200)
await putSessions(p, S)
await p.goto('http://localhost:4173/#/plan/0'); await p.reload(); await p.waitForTimeout(1300)
expect((await p.locator('.alt:visible').allTextContents()).some(t => /butterfly/.test(t)), 'plan preview shows the alternative')
await p.locator('.go:visible').click(); await p.waitForTimeout(1300)
if (await p.locator('.dlg-btn:visible').count()) { await p.locator('.dlg-btn:visible').last().click(); await p.waitForTimeout(400) }
await p.locator('.dot').nth(2).click(); await p.waitForTimeout(1200)
if (await p.locator('.dlg-btn:visible').count()) { await p.locator('.dlg-btn:visible').last().click(); await p.waitForTimeout(400) }
expect(/Zamień/.test(await p.locator('.swap:visible').textContent()), 'workout: "Zajęte? Zamień ćwiczenie" chip')

await p.locator('.swap:visible').click(); await p.waitForTimeout(500)
expect((await p.locator('.dlg-btn').allTextContents()).some(t => /butterfly/.test(t)), 'swap dialog offers the machine')

await p.locator('.dlg-btn', { hasText: 'butterfly' }).click(); await p.waitForTimeout(1200)

if (await p.locator('.dlg-btn:visible').count()) { await p.locator('.dlg-btn:visible').first().click(); await p.waitForTimeout(500) }
expect(/butterfly/.test(await p.locator('.ex-tt h1:visible').textContent()) && (await p.locator('.set:visible .weight b').allTextContents()).length === 3, 'swapped: machine flyes with their own prefilled sets')

await p.locator('.set:visible button.check').first().click(); await p.waitForTimeout(300)
await p.locator('.swap:visible').click(); await p.waitForTimeout(500)
expect(/zaliczone serie/.test(await p.locator('.dlg h2').textContent()), 'swapping with ticked sets is refused'); await p.locator('.dlg-btn').first().click(); await p.waitForTimeout(400)
await p.reload(); await p.waitForTimeout(1500)
expect(/butterfly/.test(await p.locator('.ex-tt h1:visible').textContent()), 'swap survives a reload')
await p.locator('.tb-finish').click(); await p.waitForTimeout(900); await p.locator('.save-btn').click(); await p.waitForTimeout(1300)
await p.goto('http://localhost:4173/#/progress/0'); await p.reload(); await p.waitForTimeout(1400)
expect((await p.locator('.rc-name:visible').allTextContents()).filter(t => /Rozpi/.test(t)).length === 2, 'Postępy: plan exercise + the alternative done (separate history)')
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs); await b.close()
