import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await load(p, seed())
await p.goto('http://localhost:4173/#/plan/0'); await p.reload(); await p.waitForTimeout(1500); await p.locator('.go:visible').click(); await p.waitForTimeout(1800)
await p.locator('.dlg-btn:visible').last().click().catch(() => {}); await p.waitForTimeout(300)
for (let i = 0; i < 4; i++) await p.locator('button[aria-label^="Plus 2"]:visible').first().click()
await p.locator('button.check:visible').first().click(); await p.waitForTimeout(600)
expect(/Nowy rekord.*90 kg × 8.*było 80 kg/.test((await p.locator('.rec-pop').innerText().catch(() => '')).replace(/\s+/g, ' ')), 'record pop-up: 90 kg × 8, was 80 kg')

await p.locator('.tb-finish:visible').click(); await p.waitForTimeout(1200)
expect(/90 kg × 8.*było 80 kg/.test((await p.locator('.rec-card').innerText().catch(() => '')).replace(/\s+/g, ' ')), 'summary has the record card')

await p.locator('.save-btn').click(); await p.waitForTimeout(1200)
// Postępy: newest records one row per exercise, "Wszystkie rekordy" page with the best set
await p.goto('http://localhost:4173/#/tabs/progress'); await p.reload(); await p.waitForTimeout(1500)
const prRows = await p.locator('.prs .row:not(.all-prs):visible').allInnerTexts()
expect(prRows.length >= 1 && new Set(prRows.map(t => t.split('\n')[0])).size === prRows.length, 'latest records: each exercise once', prRows)
await p.locator('.all-prs:visible').click(); await p.waitForTimeout(1300)
expect(/\/tabs\/progress\/records/.test(p.url()) && /90 kg × 8/.test(await p.locator('.recs:visible').innerText().catch(() => '')), 'records page lists the bench 90 kg × 8 as the best set')
await p.locator('.seg button:visible', { hasText: 'Wszystkie' }).click(); await p.waitForTimeout(300)
expect(await p.locator('.recs .row:visible').count() >= 1, 'records page: all time')
await p.locator('.back:visible').click(); await p.waitForTimeout(1000); await p.reload(); await p.waitForTimeout(1200) // Ionic 9.1: a typed-in hash right after an in-app back is turned back – reload first
// settings menu + a section
await p.goto('http://localhost:4173/#/settings'); await p.reload(); await p.waitForTimeout(1400)
expect((await p.locator('.menu .row b').allInnerTexts()).includes('Trening'), 'settings menu')

await p.locator('.menu .row', { hasText: 'Trening' }).click(); await p.waitForTimeout(1200)
await p.locator('.detail-row:not(.gear-row):visible').click(); await p.waitForTimeout(1200)
expect(/\/settings\/progress/.test(p.url()) && await p.locator('.row.every:visible').count() === 5, 'progression page opens')
await p.locator('.back:visible').click(); await p.waitForTimeout(1000); await p.locator('.back:visible').click(); await p.waitForTimeout(1000); expect(/\/settings$/.test(p.url()), 'back to the settings menu', p.url())
await p.locator('.menu .row', { hasText: 'Kopia' }).click(); await p.waitForTimeout(1200); expect(await p.locator('.row:visible', { hasText: 'Zapisz kopię do pliku' }).count(), 'backup page has the file export')
// colour in editor
await p.goto('http://localhost:4173/#/plan/1/edit'); await p.reload(); await p.waitForTimeout(1400)
await p.locator('.col').nth(8).click(); await p.locator('.save:visible').click(); await p.waitForTimeout(2500)
await p.goto('http://localhost:4173/#/tabs/train'); await p.reload(); await p.waitForTimeout(1500)
expect(JSON.parse(await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const q = r.result.transaction('keyval').objectStore('keyval').get('plan'); q.onsuccess = () => res(JSON.stringify(q.result?.days?.[1]?.color)) } }))) === '#5856d6', 'own training colour saved')
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs); await b.close()
