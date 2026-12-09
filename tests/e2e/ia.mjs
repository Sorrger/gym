// Tabs: one role each; Start tiles (weight, Seria + for a break); links between screens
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
// no shortcut grid on Start any more (Dec 6 2026): weight = its tile, break = the + on Seria
if (await p.locator('.shortcuts:visible, .sc:visible').count()) fail('Start: no shortcut grid')
{ const t = await p.locator('.s-week:visible').innerText(); if (!/^ten tydzień(: \d+ z \d+| zaliczony ✓|: przerwa ❄)$/.test(t)) fail('Seria: this week under the streak', t) }
await home(); await p.locator('.w-tile:visible').click(); await p.waitForTimeout(500)
if (!(await p.locator('.dlg:visible').count())) fail('weight tile: weight dialog')
await p.locator('.dlg-btn:visible').last().click(); await p.waitForTimeout(300)
await p.waitForTimeout(500); await p.locator('.s-plus:visible').click(); await p.locator('.ps-go').waitFor({ state: 'visible' }); await p.waitForTimeout(300)
// range on the calendar: 5 days back → yesterday; 8+ days back can't be picked
const iso = n => { const d = new Date(Date.now() - n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
const dayBtn = async n => {
  const sel = `.ps-day[data-d="${iso(n)}"]`
  for (const b of ['first', 'first', 'first', 'last', 'last', 'last']) { // back first, then forward (a miss may have moved on)
    if (await p.locator(sel).count()) break
    const btn = p.locator('.ps-mon button')[b]()
    if (!(await btn.isDisabled())) { await btn.click(); await p.waitForTimeout(200) }
  }
  return p.locator(sel)
}
// early in a month the earlier month can't even be opened (its days are all too far back) – also blocked
const far = await dayBtn(9); if ((await far.count()) && !(await far.isDisabled())) fail('break: more than a week back is blocked')
await (await dayBtn(5)).click(); await (await dayBtn(1)).click(); await p.waitForTimeout(200)
console.log('break range:', await p.locator('.ps-range').innerText())
if (!(await p.locator('.ps-day.mid').count()) || (await p.locator('.ps-day.e').count()) !== 1) fail('break: days between are marked')
await p.locator('.ps-go').click(); await p.waitForTimeout(600)
const pz = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const q = r.result.transaction('keyval').objectStore('keyval').get('profile'); q.onsuccess = () => res(q.result?.prefs?.pauses) } }))
console.log('pauses', JSON.stringify(pz))
if (!pz?.some(x => x.from === iso(5) && x.to === iso(1))) fail('break: backdated range saved')
// break days show in the week strip (a day with a workout keeps its tick)
{ const wd = (new Date().getDay() + 6) % 7; let bad = 0
  for (let n = 1; n <= Math.min(5, wd); n++) { const d = p.locator('.week .day').nth(wd - n); if (!(await d.locator('.dot.has').count()) && !(await d.evaluate(e => e.classList.contains('rest')))) bad++ }
  if (bad) fail('break: days of the break show in the week strip (' + bad + ' missing)') }
// … and in Historia: striped days + a row with the reason and dates
await p.goto('http://localhost:4173/#/tabs/history'); await p.reload(); await p.waitForTimeout(1500)
if (new Date(Date.now() - 5 * 864e5).getMonth() === new Date().getMonth() && !(await p.locator('.cal .day.rest:visible').count())) fail('Historia: break days in the calendar')
if (!(await p.locator('.brk:visible', { hasText: 'Kontuzja' }).count()) && !(await p.locator('.brk:visible').count())) fail('Historia: break row with its reason')
await home()
// a running break from the quick chips
await p.locator('.s-plus:visible').click(); await p.waitForTimeout(700)
await p.locator('.ps-quick button', { hasText: '2 tyg.' }).click(); await p.locator('.ps-go').click(); await p.waitForTimeout(600)
if (!(await p.locator('.home-stats em.paused:visible').count())) fail('Seria +: break shows on the streak tile')
if ((await p.locator('.s-plus:visible').getAttribute('aria-label')) !== 'Zakończ przerwę' || !(await p.locator('.s-plus.snow:visible').count())) fail('Seria +: snowflake ends the break')
await p.locator('.s-plus:visible').click(); await p.waitForTimeout(500)
await p.locator('.dlg-btn:visible', { hasText: 'Zakończ przerwę' }).click(); await p.waitForTimeout(500)
if (await p.locator('.home-stats em.paused:visible').count()) fail('Seria +: break ended')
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
