// Back after an injury: the break sheet asks how bad and where, the next workout starts lighter on the hurt part,
// the "Bolało?" chip is there and is saved with the workout.
import { launch } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load, getSessions } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
const fail = m => console.log('FAIL ' + m)
const data = seed(); await load(p, data)
// 1) the sheet: injury → severity + area + what will happen
await p.locator('.s-plus:visible').click(); await p.waitForTimeout(700)
if (!(await p.locator('.ps-sev button:visible').count())) fail('severity choice shown for an injury')
await p.locator('.ps-sev button:visible', { hasText: 'Średnia' }).click()
await p.locator('.ps-area button:visible', { hasText: 'Bark' }).click()
const how = await p.locator('.ps-how:visible').innerText(); console.log('how:', how.slice(0, 60))
if (!/60%/.test(how)) fail('the plan for a moderate injury is explained')
await p.locator('.ps-why button:visible', { hasText: 'Choroba' }).click()
if (await p.locator('.ps-sev button:visible').count()) fail('no severity for an illness')
await p.locator('.ps-why button:visible', { hasText: 'Kontuzja' }).click(); await p.waitForTimeout(200)
await p.locator('.ps-sev button:visible', { hasText: 'Średnia' }).click()
await p.locator('.ps-go').click(); await p.waitForTimeout(600)
const pauses = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const g = r.result.transaction('keyval').objectStore('keyval').get('profile'); g.onsuccess = () => res(g.result?.prefs?.pauses) } }))
const last = pauses?.[pauses.length - 1]; console.log('saved:', JSON.stringify(last))
if (!(last?.why === 'injury' && last.sev === 'mid' && last.area?.join() === 'shoulder')) fail('severity + area saved with the break')
// 2) make it a break that ended yesterday (4 days), then start Push
await p.evaluate(async () => { await new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const tx = r.result.transaction('keyval', 'readwrite'); const st = tx.objectStore('keyval'); const g = st.get('profile'); g.onsuccess = () => { const pr = g.result; const d = k => { const x = new Date(Date.now() - k * 864e5); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0') }; pr.prefs.pauses = [{ from: d(4), to: d(1), why: 'injury', sev: 'mid', area: ['shoulder'], t: Date.now() }]; st.put(pr, 'profile') }; tx.oncomplete = res } }) })
const before = Object.values(await getSessions(p)).filter(s => s.day === 0 && s.finished).sort((a, b) => (a.date < b.date ? 1 : -1))[0]
const key = Object.keys(before.ex)[0], W0 = Math.max(...before.ex[key].filter(x => x.d).map(x => x.w))
await p.goto('http://localhost:4173/#/plan/0'); await p.reload(); await p.waitForTimeout(1500)
if (!/(zwykle do|ok\.) \d+ min/.test(await p.locator('.sh-title span:visible').innerText())) fail('plan: time shown (own average "zwykle" or an estimate)')
await p.locator('.go:visible').click(); await p.waitForTimeout(1000)
if (await p.locator('.dlg-btn:visible', { hasText: 'Tak, zacznij lżej' }).count()) { await p.locator('.dlg-btn:visible', { hasText: 'Tak, zacznij lżej' }).click(); await p.waitForTimeout(1200) }
const shown = await p.evaluate(() => [...document.querySelectorAll('.weight b')].find(e => e.offsetParent)?.textContent)
const w = parseFloat(String(shown).replace(',', '.')); console.log('before the break', W0, '→ first set now', w)
if (!(w <= W0 * 0.65 && w >= W0 * 0.5)) fail('first exercise for the hurt shoulder starts at about 60%')
const chip = await p.locator('.tip-chip:visible').innerText().catch(() => ''); console.log('chip:', chip)
if (!/Powrót/.test(chip)) fail('coach chip says Powrót')
const pain = p.locator('.xchip.pain:visible')
if (!(await pain.count())) fail('"Bolało?" chip on the hurt exercise')
else {
  await pain.click(); await p.waitForTimeout(500)
  if (!/Bolało – nie przyspieszam/.test(await pain.innerText())) fail('"Bolało" turns on')
  const open = Object.values(await getSessions(p)).find(s => !s.finished)
  if (!open?.pain?.[key]) fail('pain saved with the workout')
}
// 3) settings: the comeback group, pace changes the plan in the break sheet, switching it off
await p.goto('http://localhost:4173/#/settings/training'); await p.reload(); await p.waitForTimeout(1500)
if (!(await p.locator('.cb-group:visible').count())) fail('settings: comeback group shown')
await p.locator('.pace-opt:visible', { hasText: 'Ostrożnie' }).click(); await p.waitForTimeout(400)
const pref = () => p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const g = r.result.transaction('keyval').objectStore('keyval').get('profile'); g.onsuccess = () => res(g.result?.prefs) } }))
if ((await pref())?.comebackPace !== 'slow') fail('settings: pace saved')
const foot = await p.locator('.cb-pace + .section-foot').innerText(); if (!/10% lżej/.test(foot)) fail('settings: pace explained')
const gapRow = p.locator('.cb-group .row', { hasText: 'Przerwa od' }); if (!(await gapRow.count())) fail('settings: gap days stepper')
// the same sheet from the Trening tab
await p.goto('http://localhost:4173/#/tabs/train'); await p.reload(); await p.waitForTimeout(1500)
await p.locator('.t-pause:visible').click(); await p.waitForTimeout(700)
if (await p.locator('.ps-why button:visible', { hasText: 'Kontuzja' }).count()) {
  await p.locator('.ps-why button:visible', { hasText: 'Kontuzja' }).click()
  await p.locator('.ps-sev button:visible', { hasText: 'Średnia' }).click()
  const how2 = await p.locator('.ps-how:visible').innerText(); console.log('slow how:', how2.slice(0, 70))
  if (!/50%/.test(how2) || !/5 treningów/.test(how2)) fail('break sheet follows the pace (slow: 50%, 5 workouts)')
} else console.log('(break already on – sheet check skipped)')
// 4) a saved break can be edited and deleted from Historia (tap its row)
{
  const prefsNow = () => p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const g = r.result.transaction('keyval').objectStore('keyval').get('profile'); g.onsuccess = () => res(g.result?.prefs?.pauses || []) } }))
  const t0 = (await prefsNow())[0]?.t
  await p.goto('http://localhost:4173/#/tabs/history'); await p.reload(); await p.waitForTimeout(1500)
  const row = p.locator('.brk:visible').first()
  if (!(await row.count())) fail('history: the break row')
  else {
    await row.click(); await p.waitForTimeout(800)
    if (!/Edytuj przerwę/.test(await p.locator('.ps-head:visible').innerText())) fail('history: tapping a break opens it for editing')
    if (!(await p.locator('.ps-why button.on:visible', { hasText: 'Kontuzja' }).count())) fail('edit: the saved reason is preselected')
    await p.locator('.ps-why button:visible', { hasText: 'Choroba' }).click()
    if ((await p.locator('.ps-light:visible').getAttribute('aria-checked')) !== 'true') fail('edit: "start lighter" on by default')
    await p.locator('.ps-light:visible').click()
    const gb = await p.locator('.ps-go:visible').boundingBox(); if (!(gb && gb.height >= 44)) fail('save button is a full-size button ' + JSON.stringify(gb))
    await p.locator('.ps-go:visible').click(); await p.waitForTimeout(800)
    const after = await prefsNow()
    if (!(after.length === 1 && after[0].why === 'ill' && after[0].t === t0 && after[0].light === false)) fail('edit: the same break changed (reason + no lighter start), not a new one', JSON.stringify(after))
    await p.locator('.brk:visible').first().click(); await p.waitForTimeout(800)
    await p.locator('.ps-del:visible').click(); await p.waitForTimeout(500)
    await p.locator('.dlg-btn', { hasText: 'Usuń' }).click(); await p.waitForTimeout(800)
    if ((await prefsNow()).length !== 0) fail('delete: the break is gone')
    if (await p.locator('.brk:visible').count()) fail('delete: the row is gone from Historia')
  }
}
// 5) first workout after a finished injury break: asked whether to start lighter; "normal weights" is saved
{
  await p.evaluate(async () => { await new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const tx = r.result.transaction('keyval', 'readwrite'); const st = tx.objectStore('keyval'); const g = st.get('profile'); g.onsuccess = () => { const pr = g.result; const d = k => { const x = new Date(Date.now() - k * 864e5); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0') }; pr.prefs.pauses = [{ from: d(8), to: d(1), why: 'injury', sev: 'mid', area: ['shoulder'], t: 99 }]; st.put(pr, 'profile') }; tx.oncomplete = res } }) })
  // drop workouts from after the break (the earlier steps started one)
  await p.evaluate(async () => { await new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const tx = r.result.transaction('keyval', 'readwrite'); const st = tx.objectStore('keyval'); const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10); const c = st.openCursor(); c.onsuccess = () => { const cur = c.result; if (!cur) return; if (String(cur.key).startsWith('s:') && cur.value?.date > y) cur.delete(); cur.continue() }; tx.oncomplete = res } }) })
  await p.goto('http://localhost:4173/#/plan/1'); await p.reload(); await p.waitForTimeout(1500)
  await p.locator('.go:visible').click(); await p.waitForTimeout(800)
  let asked = false
  for (let k = 0; k < 4 && await p.locator('.dlg-btn:visible').count(); k++) {
    const txt = await p.locator('.dlg:visible').innerText()
    if (/Pierwszy trening po przerwie/.test(txt)) { asked = /\d+%/.test(txt); await p.locator('.dlg-btn:visible', { hasText: 'Nie, normalne ciężary' }).click() }
    else await p.locator('.dlg-btn:visible').first().click()
    await p.waitForTimeout(500)
  }
  const pz = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const g = r.result.transaction('keyval').objectStore('keyval').get('profile'); g.onsuccess = () => res(g.result?.prefs?.pauses || []) } }))
  if (!asked) fail('first workout after the break asks about starting lighter (with the %)')
  else if (!(pz[0]?.asked && pz[0].light === false)) fail('"normal weights" saved on the break ' + JSON.stringify(pz))
}
// 6) a finished workout can be marked "lżejszy trening / gorszy dzień" (saved, moves updated)
{
  const old = Object.values(await getSessions(p)).filter(x => x.finished).sort((a, b) => (a.date < b.date ? 1 : -1))[0]
  await p.goto('http://localhost:4173/#/session/' + old.id); await p.reload(); await p.waitForTimeout(1500)
  const row = p.locator('.easy:visible')
  if (!(await row.count())) fail('session: the "lighter workout" switch')
  else {
    const before = await p.locator('.grid .tm b').innerText()
    await row.click(); await p.waitForTimeout(800)
    if ((await p.locator('.grid .tm b').innerText()) !== before) fail('session: marking it lighter must not change the workout time ' + before)
    await p.locator('.grid .tm').click(); await p.waitForTimeout(500)
    if (!/Godzina końca/.test(await p.locator('.dlg:visible').innerText())) fail('session: tapping the time lets you fix the end')
    await p.locator('.dlg input').fill('23:59'); await p.locator('.dlg-btn:visible', { hasText: 'Zapisz' }).click(); await p.waitForTimeout(600)
    const now = (await getSessions(p))[old.id]
    if (!(now?.ended && new Date(now.ended).getHours() === 23)) fail('session: end time typed by hand saved')
    if (!(now?.easy && now.updated > (old.updated || 0))) fail('session: marked lighter is saved and moves updated')
  }
}
// 4) Start says what happens after time off: nothing after a normal rhythm, a note after ~10 months away
{ const c2 = await b.newContext({ ...devices['iPhone 15'] }); await c2.addInitScript(() => localStorage.setItem('onboarded', '1'))
  const q = await c2.newPage(); q.on('pageerror', e => errs.push(e.message))
  await load(q, seed())
  if (await q.locator('.back-row:visible').count()) fail('home: no "back after a break" note when training normally')
  const old = Object.fromEntries(Object.entries(seed()).map(([id, s]) => { const d = new Date(s.date + 'T12:00'); d.setDate(d.getDate() - 300); return [id, { ...s, date: d.toISOString().slice(0, 10), started: s.started - 300 * 864e5, updated: s.updated - 300 * 864e5 }] }))
  await load(q, old)
  const note = await q.locator('.back-row:visible').innerText().catch(() => '')
  if (!(/mies\. bez treningu/.test(note) && /połowy dawnych ciężarów/.test(note))) fail('home: after ~10 months off the note says how the coach starts: ' + note)
  await c2.close() }
console.log('errs', errs); if (errs.filter(e => !/ionPageElement/.test(e)).length) fail('page errors')
await b.close()
