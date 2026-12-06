// Sliders and sideways lists keep their swipe: the iOS back-swipe is off while such a touch lasts,
// and a drag that starts on a field / slider on the workout screen never changes the exercise
import { launch } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
const fail = m => console.log('FAIL ' + m)
await load(p, seed())
const touch = (sel, type) => p.evaluate(([sel, type]) => {
  const el = document.querySelector(sel); const r = el.getBoundingClientRect()
  const t = new Touch({ identifier: 1, target: el, clientX: r.left + 5, clientY: r.top + r.height / 2 })
  el.dispatchEvent(new TouchEvent(type, { touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true, cancelable: true }))
}, [sel, type])
const swipeOn = () => p.evaluate(() => [...document.querySelectorAll('ion-router-outlet')].map(o => o.swipeGesture !== false))
await p.goto('http://localhost:4173/#/settings/look'); await p.reload(); await p.waitForTimeout(1500)
await touch('ion-content:not(.ion-page-hidden) input.tint', 'touchstart')
const during = await swipeOn(); await touch('ion-content:not(.ion-page-hidden) input.tint', 'touchend'); const after = await swipeOn()
console.log('slider: during', during, 'after', after)
if (during.some(Boolean)) fail('back-swipe off while dragging the slider')
if (!after.every(Boolean)) fail('back-swipe back on after the finger lifts')
await touch('.themes .th', 'touchstart'); const th = await swipeOn(); await touch('.themes .th', 'touchend')
if (th.some(Boolean)) fail('back-swipe off on the sideways theme list')
await touch('.st', 'touchstart'); const normal = await swipeOn(); await touch('.st', 'touchend')
if (!normal.every(Boolean)) fail('ordinary buttons keep the back-swipe')
// workout: a sideways drag starting on a number field doesn't switch the exercise
await p.goto('http://localhost:4173/#/plan/0'); await p.reload(); await p.waitForTimeout(1500)
await p.locator('.go:visible').click(); await p.waitForTimeout(2000)
if (await p.locator('.dlg:visible').count()) { await p.locator('.dlg-btn:visible').last().click(); await p.waitForTimeout(500) }
const dots = async () => p.evaluate(() => [...document.querySelectorAll('.dots > *')].findIndex(d => d.classList.contains('on')))
const before = await dots()
const drag = (sel) => p.evaluate(sel => {
  const el = document.querySelector(sel), sw = document.querySelector('.swipe'); const r = el.getBoundingClientRect()
  const a = new Touch({ identifier: 2, target: el, clientX: r.left + r.width / 2, clientY: r.top + 5 }), z = new Touch({ identifier: 2, target: el, clientX: r.left + r.width / 2 - 160, clientY: r.top + 5 })
  el.dispatchEvent(new TouchEvent('touchstart', { touches: [a], changedTouches: [a], bubbles: true }))
  el.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [z], bubbles: true }))
  return !!sw
}, sel)
await p.evaluate(() => { const i = document.createElement('input'); i.id = 'probe'; i.style.cssText = 'display:block;width:200px'; document.querySelector('.swipe').prepend(i) })
await drag('#probe'); await p.waitForTimeout(700)
const mid = await dots()
await drag('.swipe'); await p.waitForTimeout(700)
const end = await dots()
console.log('exercise dot', before, mid, end)
if (mid !== before) fail('a drag that starts on a field keeps the exercise')
if (end === before) fail('a normal swipe still changes the exercise')
console.log('errs', errs)
if (errs.filter(e => !/ionPageElement/.test(e)).length) fail('page errors')
await b.close()
