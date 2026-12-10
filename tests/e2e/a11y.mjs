// Accessibility (VoiceOver / TalkBack, WCAG 2 AA) with axe-core on the main screens: no unlabelled buttons, links or
// images, no buttons inside buttons, valid aria. Colour contrast is checked separately on a short allow-list:
// future calendar days are faint on purpose, buttons filled with a plan colour use the plan's own colour.
// Also: the text size choice scales the interface.
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
import { readFileSync } from 'node:fs'
const AXE = readFileSync(new URL('../../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8')
const b = await launch(); const c = await b.newContext({ ...devices['iPhone 15'], bypassCSP: true }); const p = await c.newPage()
const errs = []; p.on('pageerror', e => errs.push(e.message))
await load(p, seed())
const STRICT = ['button-name', 'link-name', 'image-alt', 'role-img-alt', 'svg-img-alt', 'nested-interactive', 'aria-allowed-attr', 'aria-required-attr', 'aria-valid-attr', 'aria-valid-attr-value', 'aria-hidden-focus', 'label', 'duplicate-id-aria', 'list', 'listitem']
const OK_FAINT = /future|\.dot\.num|\.none|\.go\b|\.tb-meta|data-v-/
for (const r of ['/tabs/home', '/tabs/train', '/tabs/progress', '/tabs/history', '/tabs/profile', '/settings', '/settings/look', '/tabs/profile/badges', '/plan/0']) {
  await p.goto('http://localhost:4173/#' + r); await p.reload(); await p.waitForTimeout(1500)
  await p.addScriptTag({ content: AXE })
  const v = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'], resultTypes: ['violations'] })).violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target.join(' ')) })))
  const strict = v.filter(x => STRICT.includes(x.id))
  expect(!strict.length, r + ': screen readers get a name for every control', strict.map(x => x.id + ' ' + x.nodes.slice(0, 3).join(', ')))
  const low = (v.find(x => x.id === 'color-contrast')?.nodes || []).filter(n => !OK_FAINT.test(n))
  expect(low.length <= 3, r + ': text contrast 4.5:1 (a few coloured labels allowed)', low.slice(0, 6))
}
await p.goto('http://localhost:4173/#/settings/look'); await p.reload(); await p.waitForTimeout(1300)
await p.locator('.txt-size button', { hasText: /^Większy$/ }).click(); await p.waitForTimeout(300)
expect(await p.evaluate(() => document.documentElement.style.zoom) === '1.12', 'text size "Większy" scales the interface')
await p.reload(); await p.waitForTimeout(1500)
expect(await p.evaluate(() => document.documentElement.style.zoom) === '1.12', 'and it stays after a restart')
await p.locator('.txt-size button', { hasText: /^Normalny$/ }).click(); await p.waitForTimeout(300)
expect(!(await p.evaluate(() => document.documentElement.style.zoom)), '"Normalny" = no scaling')
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs)
await b.close()
