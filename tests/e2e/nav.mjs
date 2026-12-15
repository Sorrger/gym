import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const U = 'http://localhost:4173/#'
for (const mode of ['light', 'dark']) {
  const ctx = await b.newContext({ ...devices['iPhone 15'] })
  await ctx.addInitScript(m => localStorage.setItem('look', JSON.stringify({ mode: m })), mode)
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message + ' @' + p.url().split('#')[1]))
  await load(p, seed())
  const where = async () => { await p.waitForTimeout(900); const h = await p.evaluate(() => { const v = [...document.querySelectorAll('h1, ion-title, .t-large')].filter(e => e.offsetParent && e.getBoundingClientRect().width > 0).map(e => e.textContent.trim()); return v[0] || '' }); const tab = await p.evaluate(() => { const e = [...document.querySelectorAll('ion-tab-button.tab-selected')].find(x => x.offsetParent); return e ? e.id : '-' }); return p.url().split('#')[1] + ' | ' + h.slice(0, 30) + ' | tab=' + tab }
  // want: a path, or a RegExp (the Start banner shows the suggested training, which depends on the day of the week)
  const log = async (l, want) => { const w = await where(), at = w.split(' | ')[0]; expect(want instanceof RegExp ? want.test(at) : at === want, `${mode} ${l} → ${want}`, w) }
  const PLAN_PAGE = /^\/plan\/\d+$/
  for (const t of ['progress', 'train', 'history', 'profile', 'home']) { await p.locator(t === "train" ? "ion-tab-button.center" : `#tab-button-${t}`).click(); await log('tab ' + t, '/tabs/' + t) }
  await p.locator('.banner').click(); await log('banner → plan preview', PLAN_PAGE)
  await p.locator('button.rb[aria-label="Wróć"]:visible').first().click(); await log('back', '/tabs/home')
  await p.locator('ion-tab-button.center').click(); await p.waitForTimeout(500)
  await p.locator('.row:visible', { hasText: 'Edytuj plan' }).click(); await log('Edytuj plan', '/plans')
  await p.locator('.back:visible, ion-back-button:visible').first().click(); await log('back', '/tabs/train')
  await p.locator('#tab-button-profile').click(); await p.waitForTimeout(400)
  await p.locator('.gear:visible').click(); await log('Ustawienia', '/settings')
  await p.locator('.back:visible').first().click(); await log('back', '/tabs/profile')
  await p.locator('#tab-button-progress').click(); await p.waitForTimeout(400)
  await p.locator('.ptabs button', { hasText: 'Treningi' }).click(); await p.waitForTimeout(300)
  await p.locator('.pcard:visible').first().click(); await log('plan progress', '/progress/0')
  await p.locator('ion-back-button:visible').first().click(); await log('back', '/tabs/progress')
  expect(/Treningi/.test(await p.locator('.ptabs button.on').textContent()), mode + ' Postępy keeps its pill tab after back')
  await p.locator('.ptabs button', { hasText: 'Ciało' }).click(); await p.waitForTimeout(300)
  if (!(await p.locator('.muscles:visible').count())) expect(false, 'Ciało opens on Sylwetka (muscle map)')
  await p.locator('.bsub button', { hasText: 'Waga' }).click(); await p.waitForTimeout(300)
  if (!(await p.locator('.wpanel:visible').count())) expect(false, 'weight panel inside Postępy → Ciało → Waga')
  await p.locator('.bsub button', { hasText: 'Sylwetka' }).click(); await p.waitForTimeout(200)
  await p.locator('#tab-button-history').click(); await p.waitForTimeout(500)
  const row = p.locator('.hrow:visible, .ios-group .row:visible, ion-item:visible').first(); if (await row.count()) { await row.click(); expect(/^\/session\//.test((await where()).split(' | ')[0]), mode + ' history row → session'); await p.locator('.rb:visible').first().click(); await log('back', '/tabs/history') }
  await p.locator('#tab-button-home').click(); await p.waitForTimeout(400)
  await p.locator('.banner:visible').click(); await log('plan preview', PLAN_PAGE); await p.locator('.rb:visible, ion-back-button:visible').first().click(); await log('back', '/tabs/home')
  const DEEP = { '/tabs/train': '/tabs/train', '/plans': '/plans', '/weight': '/tabs/progress', '/tabs/settings': '/settings', '/tabs/weight': '/tabs/progress', '/tabs/plans': '/plans', '/nonsense': '/tabs/home', '/tabs/xyz': '/tabs/home', '/plan/1': '/plan/1', '/progress/2': '/progress/2' }
  for (const [r, want] of Object.entries(DEEP)) { await p.goto(U + r); await p.reload(); await p.waitForTimeout(800); await log('deep ' + r, want) }
  expect(!errs.filter(e => !/ionPageElement/.test(e)).length, mode + ' no page errors', errs); await ctx.close()
}
await b.close()
