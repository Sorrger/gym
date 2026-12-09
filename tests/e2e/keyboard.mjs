// The phone keyboard (simulated: the visible viewport shrinks like iOS does): the page never slides up (the top bar
// stays), a field low on the page scrolls above the keys, and everything is back when the keyboard closes.
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] })
await ctx.addInitScript(() => {
  localStorage.setItem('onboarded', '1')
  // a fake visualViewport we can shrink (Chromium has no on-screen keyboard)
  const vv = new EventTarget(); let h = null
  Object.defineProperty(vv, 'height', { get: () => h ?? window.innerHeight }); Object.defineProperty(vv, 'width', { get: () => window.innerWidth })
  Object.defineProperty(vv, 'offsetTop', { get: () => 0 }); Object.defineProperty(vv, 'scale', { get: () => 1 })
  Object.defineProperty(window, 'visualViewport', { get: () => vv })
  window.__kb = px => { h = px == null ? null : window.innerHeight - px; vv.dispatchEvent(new Event('resize')) }
})
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await load(p, seed())
await p.goto('http://localhost:4173/#/profile/edit'); await p.reload(); await p.waitForTimeout(1500)
const field = p.locator('input[placeholder="np. nazwa klubu"]')
await field.scrollIntoViewIfNeeded()
// put the field near the bottom of the screen, then "open the keyboard"
await p.evaluate(() => { const sc = document.querySelector('ion-content').shadowRoot.querySelector('.inner-scroll'); sc.scrollTop = 0 })
await p.waitForTimeout(300)
await field.focus(); await p.evaluate(() => window.__kb(340)); await p.waitForTimeout(900)
const r = await field.evaluate(e => { const b = e.getBoundingClientRect(); return { bottom: b.bottom, top: b.top, vis: window.visualViewport.height, kb: document.body.classList.contains('kb-open'), y: window.scrollY } })
expect(r.kb, 'keyboard open is noticed (kb-open)', r)
expect(r.bottom <= r.vis && r.top > 50, 'the focused field sits above the keyboard and below the top bar', r)
expect(r.y === 0, 'the page itself did not slide up (top bar stays)', r)
const bar = await p.evaluate(() => { const m = [...document.querySelectorAll('.mini-bar')].find(x => x.offsetParent); const b = m?.querySelector('.mb-back')?.getBoundingClientRect(); return { on: m?.classList.contains('on'), y: b?.y } })
expect(bar.on && bar.y >= 0, 'the page scrolled inside: the small top bar with ‹ back is shown', bar)
// close the keyboard
await p.evaluate(() => { document.activeElement.blur(); window.__kb(null) }); await p.waitForTimeout(500)
expect(!(await p.evaluate(() => document.body.classList.contains('kb-open'))) && (await p.evaluate(() => window.scrollY)) === 0, 'keyboard closed: back to normal')
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs)
await b.close()
