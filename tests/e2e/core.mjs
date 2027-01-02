// Ready core sets: started on their own from the Trening tab, added to an open workout, and from the "+" catalogue.
import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { seed, load, getSessions } from './seed.mjs'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'] })
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
await load(p, seed())
const open = async () => Object.values(await getSessions(p)).find(s => !s.finished)
const train = async () => { await p.goto('http://localhost:4173/#/tabs/train'); await p.reload(); await p.waitForTimeout(1500) }
await train()
await p.locator('.core:visible').click(); await p.waitForTimeout(1500)
expect(await p.locator('.cs-card:visible').count() === 3, 'three sets in the sheet')
if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-sheet.png' })
await p.locator('.cs-go').nth(2).click(); await p.waitForTimeout(2500)
let s = await open()
expect(s?.day === -1 && s.extra?.length === 5, 'the home set starts as its own workout', s?.extra)
expect(await p.locator('.dots .dot:not(.add)').count() === 5 && !(await p.locator('.ep-search:visible').count()), 'all exercises shown, the catalogue stays closed')
if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-workout.png' })
// the other set goes into the same open workout from the sheet
await train(); await p.locator('.core:visible').click(); await p.waitForTimeout(1500)
expect(/Dodaj do otwartego/.test(await p.locator('.cs-go').first().innerText()), 'the button says it adds to the open workout')
await p.locator('.cs-go').first().click(); await p.waitForTimeout(2000)
s = await open()
expect(s?.extra?.length === 6, 'only the missing exercise is added', s?.extra?.map(e => e[0]))
// from "+" in a workout
await p.locator('.dot.add:visible').click(); await p.waitForTimeout(1500)
expect(await p.locator('.ep-set:visible').count() === 3, 'the sets are on top of the catalogue')
if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-picker.png' })
await p.locator('.ep-set:visible').first().click(); await p.waitForTimeout(1200)
expect((await open()).extra.length === 6, 'nothing added twice')
await p.locator('.dot.add:visible').click(); await p.waitForTimeout(1200)
await p.locator('.ep-set:visible').nth(1).click(); await p.waitForTimeout(1200)
if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-grow.png' })
expect((await open()).extra.length === 8, 'the growth set adds its two new exercises')
console.log('errs', errs); expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs)
await b.close()
