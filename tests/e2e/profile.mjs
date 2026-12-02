// Profil: "O mnie" fields (saved in the account record), avatar colour, account rows, data rows, delete asks first
import { launch } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] }); await ctx.addInitScript(() => localStorage.setItem('onboarded', '1'))
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
const fail = m => console.log('FAIL ' + m)
await load(p, seed())
await p.goto('http://localhost:4173/#/tabs/profile'); await p.reload(); await p.waitForTimeout(1500)
const save = async () => { await p.locator('.dlg-btn', { hasText: 'Zapisz' }).click(); await p.waitForTimeout(500) }
const open = async t => { await p.locator('.field', { hasText: t }).click(); await p.waitForTimeout(400) }
await open('Nick'); await p.locator('.dlg input').fill('Sorrger'); await save()
await open('Imię'); await p.locator('.dlg input').fill('Dawid'); await save()
await open('Doświadczenie'); await p.locator('.dlg-chip', { hasText: 'Średni' }).click(); await save()
await open('Cel treningowy'); await p.locator('.dlg-chip', { hasText: 'Masa' }).click(); await save()
await open('Siłownia'); await p.locator('.dlg input').fill('Calypso'); await save()
await open('Wzrost'); await p.locator('.dlg input').fill('20'); await save()
const h0 = await p.locator('.field', { hasText: 'Wzrost' }).locator('.val').innerText(); if (h0 !== 'Dodaj') fail('height 20 cm should be refused: ' + h0)
await open('Wzrost'); await p.locator('.dlg input').fill('182'); await save()
await p.locator('.dot').nth(3).click(); await p.waitForTimeout(400)
await p.reload(); await p.waitForTimeout(1500)
const vals = (await p.locator('.field .val').allInnerTexts()).join(' | '); console.log('vals:', vals)
if (vals !== 'Sorrger | Dawid | Średni | Masa | Calypso | 182 cm') fail('fields not kept after reload')
const hero = (await p.locator('.me').innerText()).replace(/\s+/g, ' '); console.log('hero:', hero)
if (!hero.includes('Dawid · Calypso') || !hero.includes('Średni') || !hero.includes('Masa')) fail('hero shows name, gym, level, goal')
const prof = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const q = r.result.transaction('keyval').objectStore('keyval').get('profile'); q.onsuccess = () => res(q.result) } }))
console.log('stored info:', JSON.stringify(prof.info))
if (prof.info?.color !== '#34c759' || prof.info?.height !== 182) fail('info stored in the profile record')
// clearing a field removes it
await open('Siłownia'); await p.locator('.dlg-btn', { hasText: 'Usuń' }).click(); await p.waitForTimeout(400)
if ((await p.locator('.field', { hasText: 'Siłownia' }).locator('.val').innerText()) !== 'Dodaj') fail('clear a field')
// account + data rows
console.log('account:', (await p.locator('.acc').innerText()).replace(/\s+/g, ' '))
if (!/ID [0-9A-F]{8}/.test(await p.locator('.acc').innerText())) fail('short account id')
if ((await p.locator('.signin').count()) !== 2) fail('Google + Apple rows')
const data = await p.locator('.row', { hasText: 'Zapisane w apce' }).innerText(); console.log('data:', data.replace(/\s+/g, ' '))
if (!data.includes('12 treningów')) fail('data summary')
// delete asks first and Anuluj keeps everything
await p.locator('.del-row').click(); await p.waitForTimeout(400)
if (!(await p.locator('.dlg:visible', { hasText: 'Usunąć wszystkie dane?' }).count())) fail('delete should ask')
await p.locator('.dlg-btn', { hasText: 'Anuluj' }).click(); await p.waitForTimeout(400)
if ((await p.locator('.field .val').first().innerText()) !== 'Sorrger') fail('cancel delete keeps data')
// English
await p.evaluate(() => localStorage.setItem('lang', 'en')); await p.reload(); await p.waitForTimeout(1800)
const txt = await p.locator('ion-content:visible').first().innerText()
const pl = txt.split('\n').filter(l => /[ąćęłńóśźż]|Dodaj|Konto|Siłownia|Wzrost/.test(l) && !/Sorrger|Dawid/.test(l)); console.log('polish left in English:', pl)
if (pl.length) fail('untranslated: ' + pl.join(' / '))
console.log('errs', errs)
await b.close()
