import { launch, expect } from './lib.mjs'
import { devices } from 'playwright-core'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const b = await launch()
const ctx = await b.newContext({ ...devices['iPhone 15'], acceptDownloads: true }).then(async c => { await c.addInitScript(() => localStorage.setItem('onboarded', '1')); return c })
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + p.url()))
const go = async h => { await p.goto('http://localhost:4173/' + h); await p.reload(); await p.waitForTimeout(1500) }
const close = async () => { while (await p.locator('.dlg-btn:visible').count()) { await p.locator('.dlg-btn:visible').last().click(); await p.waitForTimeout(400) } }
// start Push, tick bench set 1, go to last exercise (6)
await go('#/plan/0'); await p.locator('.go:visible').click(); await p.waitForTimeout(1300); await close()
await p.locator('.set:visible button.check').first().click(); await p.waitForTimeout(400)
await p.locator('.dot').nth(5).click(); await p.waitForTimeout(1000); await close()
const wurl = p.url()
// edit plan: delete bench (ex 1) and last two
await go('#/plan/0/edit')
expect(await p.locator('.info.warn').count() === 1, 'editing the plan with a workout open warns')
for (const k of [5, 4, 0]) { await p.locator('.card.ex').nth(k).locator('[aria-label="Usuń"]').click(); await p.waitForTimeout(300); await p.locator('.dlg-btn', { hasText: 'Usuń' }).click(); await p.waitForTimeout(300) }
await p.locator('.save').click(); await p.waitForTimeout(3000)
await p.goto(wurl); await p.reload(); await p.waitForTimeout(1800); await close()
expect(await p.locator('.ex-tt h1:visible').count() && await p.locator('.dot').count() >= 3, 'the open workout still works after the plan changed')
await p.locator('.tb-finish').click(); await p.waitForTimeout(1000)

await p.locator('.save-btn').click(); await p.waitForTimeout(1500)
await go('#/tabs/history'); await p.locator('.hist-list ion-item:visible').first().click({ force: true }); await p.waitForTimeout(1300)
expect((await p.locator('.ex-head b:visible').allTextContents()).length >= 3, 'its summary lists the exercises done')
// export file contains plan
await go('#/settings/backup')
const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.locator('button.row', { hasText: 'Zapisz kopię do pliku' }).click()])
const txt = dl ? Buffer.concat(await (await dl.createReadStream()).toArray()).toString() : '{}'
expect(!!JSON.parse(txt).plan?.days, 'file export contains the own plan')
// phone 2 (no workouts yet): load that file in Kopia zapasowa → the edited plan comes too (the app reloads into it)
const file = join(tmpdir(), 'gym-edit2.json'); if (dl) await dl.saveAs(file)
const c2 = await b.newContext({ ...devices['iPhone 15'] }).then(async c => { await c.addInitScript(() => localStorage.setItem('onboarded', '1')); return c }); const q = await c2.newPage(); q.on('pageerror', e => errs.push('p2 ' + e.message))
await q.goto('http://localhost:4173/#/settings/backup'); await q.waitForTimeout(1500)
await q.locator('input[type=file][accept*=json]').setInputFiles(file); await q.waitForTimeout(4000)
await q.goto('http://localhost:4173/#/plan/0'); await q.reload(); await q.waitForTimeout(1500)
expect(await q.locator('.ex-body > b:visible').count() === 3, 'second phone gets the edited plan from the file (3 exercises)', await q.locator('.ex-body > b:visible').count())
expect(!errs.filter(e => !/ionPageElement/.test(e)).length, 'no page errors', errs); await b.close()
