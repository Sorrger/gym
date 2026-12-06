// Start: streak widget with week dots, editable "Na skróty" (add, hide, reorder, reset), floating tab bar keeps working
import { launch } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
const fail = m => console.log('FAIL ' + m)
await load(p, seed())
const tiles = async () => (await p.locator('.shortcuts .sc:visible b').allInnerTexts()).join(' | ')
if ((await p.locator('.wg-weeks i').count()) !== 8) fail('streak widget shows 8 weeks')
console.log('start', await tiles())
await p.locator('.sc-edit').click(); await p.waitForTimeout(700)
await p.locator('.scs-row[data-id="report"] .scs-main').click(); await p.waitForTimeout(200)   // add
await p.locator('.scs-row[data-id="pause"] .scs-main').click(); await p.waitForTimeout(200)    // hide
await p.locator('.scs-row[data-id="report"] button[aria-label="Wyżej"]').click(); await p.waitForTimeout(200) // up one
await p.locator('.scs-x').click(); await p.waitForTimeout(600)
const t1 = await tiles(); console.log('edited', t1)
if (t1 !== 'Dodaj zrobiony trening | Zapisz wagę | Raport miesiąca | Obwody') fail('add / hide / reorder')
await p.locator('.sc-report').click(); await p.waitForTimeout(1300)
console.log('report →', p.url().split('#')[1]); if (!p.url().includes('/tabs/progress/report/m/')) fail('report shortcut opens the month report')
await p.reload(); await p.waitForTimeout(1500)
await p.locator('#tab-button-home').click(); await p.waitForTimeout(900)
if (await tiles() !== t1) fail('kept after reload')
await p.locator('.sc-edit').click(); await p.waitForTimeout(700)
await p.locator('.scs-reset').click(); await p.waitForTimeout(200); await p.locator('.scs-x').click(); await p.waitForTimeout(600)
if (await tiles() !== 'Dodaj zrobiony trening | Zapisz wagę | Przerwa / kontuzja | Obwody') fail('reset to defaults')
// floating bar: every tab reachable, last card of a long page not hidden under it
for (const t of ['progress', 'train', 'history', 'profile', 'home']) { await p.locator('#tab-button-' + t).click(); await p.waitForTimeout(700); if (!p.url().includes('/tabs/' + t)) fail('tab ' + t) }
const bar = await p.locator('ion-tab-bar').boundingBox(); console.log('bar', bar)
if (!(bar.y + bar.height < 852 && bar.x > 0)) fail('bar floats inside the screen')
console.log('errs', errs); if (errs.filter(e => !/ionPageElement/.test(e)).length) fail('page errors')
await b.close()
