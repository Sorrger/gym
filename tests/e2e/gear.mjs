// Mój sprzęt: off by default; dumbbell list, machine step; ± in a workout lands only on weights the gym has
import { launch } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
const fail = m => console.log('FAIL ' + m)
await load(p, seed())
await p.goto('http://localhost:4173/#/settings/training'); await p.reload(); await p.waitForTimeout(1400)
const sub = await p.locator('.gear-row:visible .grow span').first().innerText()
if (!/Wyłączone/.test(sub)) fail('off by default: ' + sub)
await p.locator('.gear-row:visible').click(); await p.waitForTimeout(1200)
if (!p.url().endsWith('/settings/gear')) fail('row opens Mój sprzęt')
if (await p.locator('.gear-db:visible').count()) fail('details hidden while off')
await p.locator('.sw-row:visible', { hasText: 'Dopasuj ciężary' }).click(); await p.waitForTimeout(400)
await p.locator('.g-c:visible', { hasText: /^2$/ }).click()
await p.locator('.g-range input').nth(0).fill('20'); await p.locator('.g-range input').nth(1).fill('30')
await p.locator('.g-range .btn').click(); await p.waitForTimeout(300)
const n1 = await p.locator('.gear-db').first().locator('.g-c.on').count()
await p.locator('.gear-db').first().locator('.g-c.on', { hasText: /^22$/ }).click(); await p.waitForTimeout(300)
const n2 = await p.locator('.gear-db').first().locator('.g-c.on').count()
console.log('dumbbells on', n1, '→', n2)
if (n1 !== 7 || n2 !== n1 - 1) fail('dumbbell list 20–30 co 2 and untick 22') // 6 dumbbells + the "co 2" step chip
const mc = p.locator('.mc-list .row').first()
if (!(await mc.count())) fail('machines of the plan listed')
else {
  await mc.click(); await p.waitForTimeout(500)
  await p.locator('.dlg input:visible').fill('7'); await p.locator('.dlg-btn:visible', { hasText: 'Zapisz' }).first().click(); await p.waitForTimeout(400)
  const t = await mc.innerText(); console.log('machine', t.replace(/\s+/g, ' '))
  if (!/co 7 kg/.test(t)) fail('machine step saved')
}
// workout: incline dumbbell press ± jumps 20 → 24 (22 is missing)
await p.goto('http://localhost:4173/#/plan/0'); await p.reload(); await p.waitForTimeout(1500)
await p.locator('.go:visible').click(); await p.waitForTimeout(1800)
if (await p.locator('.dlg:visible').count()) { await p.locator('.dlg-btn:visible').last().click(); await p.waitForTimeout(400) }
const dots = await p.locator('.dots .dot:not(.add)').count()
let found = false
for (let i = 0; i < dots && !found; i++) {
  await p.locator('.dots .dot:not(.add)').nth(i).click(); await p.waitForTimeout(700)
  if (await p.locator('.dlg:visible').count()) { await p.locator('.dlg-btn:visible').last().click(); await p.waitForTimeout(300) }
  const title = await p.locator('.ex-title:visible, h2:visible').first().innerText().catch(() => '')
  if (/hantli/i.test(title)) found = true
}
if (!found) fail('dumbbell exercise in Push')
else {
  const w = () => p.locator('.weight:visible b').first().innerText()
  // put the first set on 20 by stepping down, then one step up must give 24 (22 was unticked)
  for (let k = 0; k < 30 && (await w()) !== '20'; k++) { await p.locator('.step:visible').first().click(); await p.waitForTimeout(60) }
  await p.locator('.step:visible').nth(1).click(); await p.waitForTimeout(200)
  const up = await w(); console.log('20 → +', up)
  if (up !== '24') fail('± jumps to the next dumbbell the gym has')
}
console.log('errs', errs)
if (errs.filter(e => !/ionPageElement/.test(e)).length) fail('page errors')
await b.close()
