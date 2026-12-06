// Ready programs: the first-start "Twój plan" step (pick for me → interview, ready list, own) and Plan → Gotowe plany
// on a phone with history (old trainings stay hidden, the program goes after them).
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const errs = []
const chat = async p => {
  const opt = async t => { await p.locator('.opt', { hasText: t }).first().click(); await p.waitForTimeout(800) }
  await p.goto('http://localhost:4173/#/welcome'); await p.waitForTimeout(1200); await opt('Polski')
  await p.locator('.skip').click(); await p.waitForTimeout(800) // no name
  await opt('Wszystko jedno'); await opt('Siła'); await opt('Kilogramy')
  await p.locator('.go').click(); await p.waitForTimeout(800) // features as they are
  await p.locator('.skip').click(); await p.waitForTimeout(800) // weight later
  return opt
}
// 1) a new phone: the chat picks a plan from the interview
{
  const ctx = await b.newContext({ ...devices['iPhone 15'], fresh: true }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message))
  const opt = await chat(p)
  expect(await p.locator('.st.wide .opt').count() === 3, '3 ways to start with the plan')
  await opt('Dobierz plan'); await opt('4'); await opt('Trochę'); await opt('Tak, długa'); await opt('60 min')
  await p.locator('.opt.tog', { hasText: 'Ręce' }).click(); await p.locator('.go').click(); await p.waitForTimeout(900)
  const card = await p.locator('.plan-card').innerText()
  expect(/Siła \+ masa \(PHUL\)/.test(card) && /Długa przerwa/.test(card) && /Priorytet: ręce/.test(card), 'goal strength + 4 days → PHUL, the card explains the break and priority', card.slice(0, 200))
  await p.locator('.pc-more').click(); await p.waitForTimeout(200)
  expect(await p.locator('.pc-ex > div').count() === 4, 'the card shows the 4 trainings with exercises')
  await p.locator('.undo').click(); await p.waitForTimeout(800)
  await p.locator('.go').click(); await p.waitForTimeout(900) // parts again, none this time
  await opt('Biorę')
  expect(/Twój plan: Siła \+ masa \(PHUL\)/.test(await p.locator('.q').innerText()), 'last step names the plan', await p.locator('.q').innerText())
  await p.locator('.go.start').click(); await p.waitForTimeout(3000)
  await p.goto('http://localhost:4173/#/tabs/train'); await p.waitForTimeout(1500)
  const t = await p.locator('ion-content:visible').innerText()
  expect(/Góra – siła/.test(t) && /Dół – masa/.test(t) && !/Upper/.test(t), 'the app runs on the chosen plan', t.slice(0, 200))
  const pr = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const g = r.result.transaction('keyval').objectStore('keyval').get('profile'); g.onsuccess = () => res(g.result?.prefs || {}) } }))
  expect(pr.coach === 'set' && pr.restTimer === true && pr.streakWeek === 0, 'answers saved before the reload (4 days of a 4-training plan → streak "cały plan")', { coach: pr.coach, rest: pr.restTimer, sw: pr.streakWeek })
  await ctx.close()
}
// 2) "Wybiorę gotowy": the list of programs
{
  const ctx = await b.newContext({ ...devices['iPhone 15'], fresh: true }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message))
  const opt = await chat(p)
  await opt('Wybiorę gotowy')
  expect(await p.locator('.prog').count() === 6, 'ready list: 6 programs', await p.locator('.prog').count())
  await p.locator('.prog', { hasText: 'FBW' }).click(); await p.waitForTimeout(900)
  await p.locator('.go.start').click(); await p.waitForTimeout(3000)
  await p.goto('http://localhost:4173/#/tabs/train'); await p.waitForTimeout(1500)
  expect(/Całe ciało A/.test(await p.locator('ion-content:visible').innerText()), 'FBW is the plan')
  const pr = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const g = r.result.transaction('keyval').objectStore('keyval').get('profile'); g.onsuccess = () => res(g.result?.prefs || {}) } }))
  expect(pr.streakWeek === 3, 'FBW (A/B) made for 3 days → streak counts 3 a week', pr.streakWeek)
  await ctx.close()
}
// 3) Plan → Gotowe plany with history: the program goes after the used trainings
{
  const ctx = await b.newContext({ ...devices['iPhone 15'] }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message))
  await load(p, seed())
  await p.goto('http://localhost:4173/#/plans'); await p.reload(); await p.waitForTimeout(1500)
  await p.locator('.ready').click(); await p.waitForTimeout(1200)
  await p.locator('.pp-tabs button', { hasText: 'Gotowe plany' }).click(); await p.waitForTimeout(300)
  await p.locator('.pp-item').filter({ has: p.locator('.pp-name', { hasText: /^Push \/ Pull \/ Nogi$/ }) }).click(); await p.waitForTimeout(300)
  await p.locator('.apply').click(); await p.waitForTimeout(500)
  await p.locator('.dlg-btn:visible', { hasText: 'Ustaw plan' }).click(); await p.waitForTimeout(3500)
  const rows = await p.locator('.ios-group .row b').allInnerTexts()
  expect(rows.join() === 'Push,Pull,Nogi', 'Plan shows only the new trainings', rows)
  await p.goto('http://localhost:4173/#/tabs/history'); await p.waitForTimeout(1500)
  expect(await p.locator('.hrow').count() > 0, 'old workouts stay in History')
  await ctx.close()
}
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs)
await b.close()
