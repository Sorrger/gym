import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'], colorScheme: process.argv[2] || 'light' }); await ctx.clock.install({ time: new Date('2026-11-24T12:00:00') })
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + p.url()))
const go = async h => { await p.goto('http://localhost:4173/' + h); await p.reload(); await p.waitForTimeout(1500) }
const close = async () => { while (await p.locator('.dlg-btn:visible').count()) { await p.locator('.dlg-btn:visible').last().click(); await p.waitForTimeout(400) } }
await go('#/tabs/home')

await p.locator('ion-tab-button', { hasText: 'Trening' }).click(); await p.waitForTimeout(1200); await p.locator('.row', { hasText: 'Edytuj plan' }).click(); await p.waitForTimeout(1200)
expect((await p.locator('.row .grow b:visible').allTextContents()).join() === 'Push,Pull,Nogi,Upper', 'plan list shows the 4 trainings', await p.locator('.row .grow b:visible').allTextContents())

// add a training
await p.locator('.add:visible').click(); await p.waitForTimeout(1300)
await p.locator('.fields input').fill('Ramiona')
await p.locator('button.wd', { hasText: 'Sb' }).click()
const c0 = p.locator('.card.ex').first()
await c0.locator('input.name').fill('Uginanie ramion ze sztangą'); await c0.locator('input.name').dispatchEvent('change')
await c0.locator('.chip', { hasText: 'Biceps' }).click()
await c0.locator('.alt-add input').fill('Uginanie na modlitewniku'); await c0.locator('.alt-add button').click()

await p.locator('.save').click(); await p.waitForTimeout(2500)
{ const L = await p.locator('.row .grow b:visible').allTextContents(); expect(/\/plans/.test(p.url()) && L.at(-1) === 'Ramiona' && /Sb/.test((await p.locator('.row .grow span:visible').allTextContents()).pop()), 'new training "Ramiona" added on Saturday', L) }
// delete Nogi
await p.locator('.row', { hasText: 'Nogi' }).click(); await p.waitForTimeout(1200)
await p.locator('.reset', { hasText: 'Usuń ten trening' }).click(); await p.waitForTimeout(400); await p.locator('.dlg-btn', { hasText: 'Usuń trening' }).click(); await p.waitForTimeout(2500)
expect((await p.locator('.row .grow b:visible').allTextContents()).join() === 'Push,Pull,Upper,Ramiona', 'Nogi deleted', await p.locator('.row .grow b:visible').allTextContents())

// home shows 4 cards (Push, Pull, Upper, Ramiona)
await go('#/tabs/train'); expect((await p.locator('.plans .plan:visible > b').allTextContents()).join() === 'Push,Pull,Upper,Ramiona', 'Trening tab follows the plan list')
// workout Ramiona: swap to alternative
await go('#/plan/4'); await p.locator('.go:visible').click(); await p.waitForTimeout(1300); await close()
expect(await p.locator('.swap:visible').count() === 1, 'own alternative offered in the workout')
await p.locator('.swap:visible').click(); await p.waitForTimeout(500); await p.locator('.dlg-btn', { hasText: 'modlitewniku' }).click(); await p.waitForTimeout(1200); await close()
expect(/modlitewniku/.test(await p.locator('.ex-tt h1:visible').textContent()), 'swapped to the alternative')
await p.locator('.set:visible button.check').first().click(); await p.waitForTimeout(300)
await p.locator('.tb-finish').click(); await p.waitForTimeout(900); await p.locator('.save-btn').click(); await p.waitForTimeout(1300)

await go('#/tabs/history'); expect((await p.locator('.legend span:visible').allTextContents()).slice(0, 4).join() === 'Push,Pull,Upper,Ramiona', 'history legend follows the plan', await p.locator('.legend span:visible').allTextContents())
// reset all
await go('#/plans'); await p.locator('.reset:visible').click(); await p.waitForTimeout(400); await p.locator('.dlg-btn', { hasText: 'Przywróć' }).click(); await p.waitForTimeout(2500)
expect((await p.locator('.row .grow b:visible').allTextContents()).join() === 'Push,Pull,Nogi,Upper', 'reset brings back the basic plan')
await go('#/tabs/history'); await p.locator('.hist-list ion-item:visible').first().click({ force: true }); await p.waitForTimeout(1300)
expect((await p.locator('.ex-head b:visible').allTextContents()).includes('Uginanie na modlitewniku'), 'a workout of the deleted training stays in history')
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs); await b.close()
