// Tabs: one role each; Start = the only place with shortcuts everywhere; links between screens
import { launch } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
const fail = m => console.log('FAIL ' + m)
await load(p, seed())
const home = async () => { if (await p.locator('#tab-button-home:visible').count()) await p.locator('#tab-button-home').click(); else { await p.goto('http://localhost:4173/#/tabs/home'); await p.reload() } await p.waitForTimeout(1500) }
const at = () => p.url().split('#')[1]
await home()
if (await p.locator('.home-stats:visible', { hasText: 'Treningi' }).count()) fail('Start: no total-workouts tile while weight is on (Historia/Postępy have it)')
// shortcuts
for (const [t, url] of [['Obwody', '/tabs/progress/measures']]) {
  await home(); await p.locator('.sc:visible', { hasText: t }).click(); await p.waitForTimeout(1300)
  console.log('shortcut', t, '→', at()); if (at() !== url) fail('shortcut ' + t)
}
await home(); await p.locator('.sc:visible', { hasText: 'Dodaj zrobiony' }).click(); await p.waitForTimeout(500)
if (!(await p.locator('.dlg:visible').count())) fail('shortcut: add a done workout opens its dialog')
await p.locator('.dlg-btn:visible').last().click(); await p.waitForTimeout(300)
// weight + break shortcuts open their dialogs; a break shows on the Seria tile and the shortcut ends it
await home(); await p.locator('.sc-weight:visible').click(); await p.waitForTimeout(500)
if (!(await p.locator('.dlg:visible').count())) fail('shortcut: weight dialog')
await p.locator('.dlg-btn:visible').last().click(); await p.waitForTimeout(300)
await p.locator('.sc-pause:visible').click(); await p.waitForTimeout(500)
await p.locator('.dlg-btn:visible', { hasText: 'Zacznij przerwę' }).click(); await p.waitForTimeout(500)
if (!(await p.locator('.home-stats em.paused:visible').count())) fail('shortcut: break shows on the streak tile')
if (!/Zakończ przerwę/.test(await p.locator('.sc-pause').innerText())) fail('shortcut: end break')
await p.locator('.sc-pause:visible').click(); await p.waitForTimeout(500)
await p.locator('.dlg-btn:visible', { hasText: 'Zakończ przerwę' }).click(); await p.waitForTimeout(500)
if (await p.locator('.home-stats em.paused:visible').count()) fail('shortcut: break ended')
// records tile → Postępy, overview, last 4 weeks
await home(); const n = await p.locator('.r-tile b').innerText(); await p.locator('.r-tile').click(); await p.waitForTimeout(1400)
const sub = await p.locator('.sub:visible').first().innerText(); console.log('records tile', n, '→', at(), sub)
if (at() !== '/tabs/progress' || !/4 tygodnie/.test(sub)) fail('records tile opens Postępy for the last 4 weeks')
// the week lives on Start only
await p.goto('http://localhost:4173/#/tabs/train'); await p.reload(); await p.waitForTimeout(1400)
if (await p.locator('.wk-chip:visible, .tab-banner.wk:visible').count()) fail('Trening tab: no second week banner')
// Profil: no repeated numbers
await p.goto('http://localhost:4173/#/tabs/profile'); await p.reload(); await p.waitForTimeout(1400)
if (await p.locator('.me .nums').count()) fail('Profil: numbers live in Postępy / Start')
// a saved workout → tap an exercise → its chart
const id = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const q = r.result.transaction('keyval').objectStore('keyval').getAllKeys(); q.onsuccess = () => res(q.result.find(k => String(k).startsWith('s:'))?.slice(2)) } }))
await p.goto('http://localhost:4173/#/session/' + id); await p.reload(); await p.waitForTimeout(1500)
const name = (await p.locator('.ex-head.press:visible b').first().innerText()).trim()
await p.locator('.ex-head.press:visible').first().click(); await p.waitForTimeout(1500)
const h = (await p.locator('ion-content:visible').last().innerText()).slice(0, 200).replace(/\s+/g, ' ')
console.log('session exercise', name, '→', at(), '|', h.slice(0, 80))
if (!at().startsWith('/exercise/') || !h.includes(name.slice(0, 15))) fail('session exercise opens its chart')
console.log('errs', errs)
await b.close()
