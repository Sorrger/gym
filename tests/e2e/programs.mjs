// Ready programs: the first-start "Twój plan" step (pick for me → interview, ready list, own) and Plan → Gotowe plany
// on a phone with history (old trainings stay hidden, the program goes after them).
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const errs = []
// 1) a new phone: welcome → plan picked by the interview
{
  const ctx = await b.newContext({ ...devices['iPhone 15'], fresh: true }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message))
  await p.goto('http://localhost:4173/#/welcome'); await p.waitForTimeout(1500)
  await p.locator('.big', { hasText: 'Polski' }).click(); await p.waitForTimeout(500)
  await p.locator('.next').click(); await p.waitForTimeout(400) // features
  await p.locator('.next').click(); await p.waitForTimeout(400) // account
  expect(await p.locator('h1', { hasText: 'Twój plan' }).count() === 1 && await p.locator('.how').count() === 3, 'welcome: plan step with 3 ways to start')
  const name = async () => (await p.locator('.pp-res .pp-name').innerText()).trim()
  const q = (i, t) => p.locator('.pp-q').nth(i).locator('xpath=following-sibling::div[1]').locator('button', { hasText: t })
  await q(0, '4').click(); await p.waitForTimeout(200)
  expect(await name() === 'Góra / Dół', '4 days → Upper/Lower', await name())
  await q(4, 'Siła').click(); await p.waitForTimeout(200)
  expect(await name() === 'Siła + masa (PHUL)', '4 days + strength → PHUL', await name())
  await q(0, '3').click(); await p.waitForTimeout(200)
  expect(await name() === 'Siła 5×5', '3 days + strength → 5×5', await name())
  await q(4, 'Mięśnie').click(); await q(0, '4').click(); await q(2, 'Długiej').click(); await q(5, 'Ręce').click(); await p.waitForTimeout(200)
  const why = await p.locator('.pp-why').innerText()
  expect(/Długa przerwa/.test(why) && /Priorytet: ręce/.test(why), 'the suggestion explains the break and the priority', why)
  await p.locator('.pp-more').click(); await p.waitForTimeout(200)
  expect(await p.locator('.pp-day').count() === 4, 'shows the 4 trainings with exercises')
  await p.locator('.next').click(); await p.waitForTimeout(400)
  expect(/Góra \/ Dół – Góra A, Dół A, Góra B, Dół B/.test(await p.locator('.lead').innerText()), 'last step names the chosen plan', await p.locator('.lead').innerText())
  await p.locator('.next').click(); await p.waitForTimeout(3000)
  await p.goto('http://localhost:4173/#/tabs/train'); await p.waitForTimeout(1500)
  const t = await p.locator('ion-content:visible').innerText()
  expect(/Góra A/.test(t) && /Dół B/.test(t) && !/Upper/.test(t), 'the app runs on the chosen plan', t.slice(0, 200))
  await ctx.close()
}
// 2) the ready list on first start: a tap opens the program's exercises
{
  const ctx = await b.newContext({ ...devices['iPhone 15'], fresh: true }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message))
  await p.goto('http://localhost:4173/#/welcome'); await p.waitForTimeout(1500)
  await p.locator('.big', { hasText: 'Polski' }).click(); await p.waitForTimeout(400)
  await p.locator('.next').click(); await p.waitForTimeout(300); await p.locator('.next').click(); await p.waitForTimeout(300)
  await p.locator('.how-list').click(); await p.waitForTimeout(300)
  expect(await p.locator('.pp-item').count() === 7, 'ready list: 6 programs + the basic plan', await p.locator('.pp-item').count())
  await p.locator('.pp-item', { hasText: 'FBW' }).click(); await p.waitForTimeout(300)
  expect(await p.locator('.pp-item.on .pp-day').count() === 2, 'FBW opens its A and B')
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
