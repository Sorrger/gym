import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
const b = await launch()
const p = await (await b.newContext({ ...devices['iPhone 15'], colorScheme: 'light' })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await p.goto('http://localhost:4173/#/settings/look'); await p.waitForTimeout(1500)
const st = () => p.evaluate(() => ({ dark: document.documentElement.classList.contains('ion-palette-dark'), accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(), bg: getComputedStyle(document.body).backgroundColor }))
console.log('start', await st())
// a new phone: the one default look (classic, Inch Up violet, like the phone), shown as such in Wygląd
expect(await p.locator('.def-look.on:visible').count() === 1 && await p.evaluate(() => document.documentElement.dataset.skin) === 'classic' && /^#7346f5$/i.test((await st()).accent), 'new phone starts on the default look', await st())
await p.locator('.seg3 button', { hasText: 'Ciemny' }).click(); await p.locator('.sw button[aria-label="Zielony"]').click(); await p.waitForTimeout(300)
console.log('dark+green', await st())
await p.reload(); await p.waitForTimeout(1500); console.log('after reload', await st())
await p.goto('http://localhost:4173/#/settings/look'); await p.waitForTimeout(800)
expect(await p.locator('.def-look:not(.on):visible').count() === 1, 'changed look: default card offers the way back')
await p.locator('.def-look:visible').click(); await p.waitForTimeout(500)
expect(await p.locator('.def-look.on:visible').count() === 1 && /^#7346f5$/i.test((await st()).accent), 'one tap → back to the default look', await st())
await p.locator('.seg3 button', { hasText: 'Ciemny' }).click(); await p.locator('.sw button[aria-label="Zielony"]').click(); await p.waitForTimeout(300)
await p.goto('http://localhost:4173/#/tabs/train'); await p.waitForTimeout(1200)
await p.goto('http://localhost:4173/#/settings/look'); await p.waitForTimeout(800)
await p.locator('.seg3:not(.txt-size) button', { hasText: 'Jak telefon' }).click(); await p.locator('.sw button[aria-label="Fiolet"]').click(); await p.waitForTimeout(300)
console.log('back to system', await st())
// weight subpage back
await p.goto('http://localhost:4173/#/tabs/progress'); await p.reload(); await p.waitForTimeout(1500); await p.locator('.ptabs button:visible', { hasText: 'Ciało' }).click(); await p.waitForTimeout(300); console.log('weight panel in Ciało', await p.locator('.wpanel:visible').count())
// old links
await p.goto('http://localhost:4173/#/tabs/settings'); await p.waitForTimeout(1200); console.log('settings →', p.url().split('#')[1])
await p.goto('http://localhost:4173/#/tabs/plans'); await p.waitForTimeout(1200); console.log('plans →', p.url().split('#')[1])
// background styles + tab banners
const cssVar = v => p.evaluate(v => getComputedStyle(document.documentElement).getPropertyValue(v).trim(), v)
await p.goto('http://localhost:4173/#/settings/look'); await p.waitForTimeout(900)
await p.locator('.seg3 button', { hasText: 'Ciemny' }).click(); await p.waitForTimeout(200)
for (const name of ['Kolorowy', 'Grafit', 'Kontrast', 'Klasyczny']) { await p.locator('.st', { hasText: name }).click(); await p.waitForTimeout(200); console.log('style', name, await cssVar('--app-bg') || 'default') }
await p.locator('.st', { hasText: 'Kolorowy' }).click(); await p.reload(); await p.waitForTimeout(1300)
const bg1 = await cssVar('--app-bg'); console.log(bg1 && bg1 !== '#000000' ? 'style kept after reload ' + bg1 : 'FAIL tinted style lost after reload')
for (const t of ['history', 'profile']) { await p.goto('http://localhost:4173/#/tabs/' + t); await p.waitForTimeout(1000); const n = await p.locator('.tab-banner:visible').count(); if (!n) console.log('FAIL no banner on', t); else console.log('banner on', t) }
await p.goto('http://localhost:4173/#/tabs/train'); await p.waitForTimeout(800)
if (await p.locator('.wk-chip:visible').count()) console.log('FAIL the week lives on Start only')
await p.goto('http://localhost:4173/#/settings/look'); await p.waitForTimeout(800)
await p.locator('.st', { hasText: 'Klasyczny' }).click(); await p.locator('.seg3:not(.txt-size) button', { hasText: 'Jak telefon' }).click()
// skins: the design language on top of the colours; the accent stays
{ const acc0 = await p.evaluate(() => JSON.parse(localStorage.getItem('look') || '{}').accent)
  expect(await p.locator('.skn').count() === 8, 'Wygląd: 8 skins to pick', await p.locator('.skn').count())
  await p.locator('.skn', { hasText: 'Naklejki' }).click(); await p.waitForTimeout(500)
  const s1 = await p.evaluate(() => ({ skin: document.documentElement.dataset.skin, acc: JSON.parse(localStorage.getItem('look') || '{}').accent, sh: getComputedStyle(document.querySelector('.pv-card')).boxShadow }))
  expect(s1.skin === 'sticker' && s1.acc === acc0 && /4px 4px 0px/.test(s1.sh), 'Naklejki: hard shadow on cards, same accent', s1)
  await p.locator('.skn', { hasText: 'Neon' }).click(); await p.waitForTimeout(500)
  expect(await p.evaluate(() => document.documentElement.dataset.skin === 'neon' && document.documentElement.classList.contains('ion-palette-dark')), 'Neon: dark mode')
  const saved = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const g = r.result.transaction('keyval').objectStore('keyval').get('profile'); g.onsuccess = () => res(g.result?.prefs?.look || null) } }))
  expect(saved?.skin === 'neon' && saved?.mode === 'dark', 'the look is saved in the account (backup / database)', saved)
  // a phone that only has the account (e.g. restored): the look comes from it
  await p.evaluate(() => localStorage.removeItem('look'))
  await p.reload(); await p.waitForTimeout(1500)
  expect(await p.evaluate(() => document.documentElement.dataset.skin) === 'neon' && await p.locator('.skn.on', { hasText: 'Neon' }).count() === 1, 'skin kept after reload')
  await p.locator('.skn', { hasText: 'Klasyczny' }).click(); await p.locator('.seg3:not(.txt-size) button', { hasText: 'Jak telefon' }).click(); await p.waitForTimeout(400)
  expect(await p.evaluate(() => document.documentElement.dataset.skin) === 'classic', 'back to Klasyczny') }
console.log('errors', errs); await b.close()
