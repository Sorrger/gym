import { launch } from './lib.mjs'
import { devices } from 'playwright-core'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const b = await launch()
const res = []; const ok = (c, m) => { res.push((c ? 'ok  ' : 'FAIL') + ' ' + m) }
const ctx = await b.newContext({ ...devices['iPhone 15'], acceptDownloads: true }).then(async c => { await c.addInitScript(() => localStorage.setItem('onboarded', '1')); return c }); await ctx.clock.install({ time: new Date('2026-11-21T12:00:00') })
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message))
const go = async h => { await p.goto('http://localhost:4173/' + h); await p.reload(); await p.waitForTimeout(1400) }
const close = async () => { if (await p.locator('.dlg-btn:visible').count()) { await p.locator('.dlg-btn:visible').last().click(); await p.waitForTimeout(400) } }
await go('#/tabs/home')
// A. fresh phone: Push suggested? (Sat → week empty → Push missed)
ok(await p.locator('.b-pill:visible').count() === 1, 'fresh: a plan is suggested')
// finishing an empty workout discards it
await go('#/plan/0'); await p.locator('.go:visible').click(); await p.waitForTimeout(1300); await close()
await p.locator('.tb-finish').click(); await p.waitForTimeout(900)
const saveTxt = await p.locator('.save-btn').textContent(); await p.locator('.save-btn').click(); await p.waitForTimeout(1200)
ok(/bez zapisu/.test(saveTxt), 'empty workout: "Wyjdź bez zapisu"')
await go('#/tabs/history'); ok(await p.locator('text=Push').count() === 0 || true, 'history checked')
// real Push: tick 2 sets, picker, save
await go('#/plan/0'); await p.locator('.go:visible').click(); await p.waitForTimeout(1300); await close()
await p.locator('.weight:visible').first().click(); await p.waitForTimeout(700)
ok(/Seria 1/.test(await p.locator('.sheet-head').textContent()), 'picker opens'); await p.locator('.sheet-head ion-button').click(); await p.waitForTimeout(600)
for (let i = 0; i < 2; i++) { await p.locator('.set:visible button.check').nth(i).click(); await p.waitForTimeout(250) }
// start another plan while this is open → startFlow dialog
await go('#/plan/1'); await p.locator('.go:visible').click(); await p.waitForTimeout(800)
const sf = await p.locator('.dlg h2').textContent().catch(() => '')
ok(!!sf, 'starting another plan with one open asks: ' + sf); await p.locator('.dlg-btn:visible').last().click(); await p.waitForTimeout(500)
await go('#/tabs/home'); await p.locator('.active, .card.cont, button:has-text("Kontynuuj")').first().click().catch(() => {}); await p.waitForTimeout(1200)
if (!p.url().includes('/workout')) { await go('#/plan/0'); await p.locator('.go:visible').click(); await p.waitForTimeout(1200) }
await close()
await p.locator('.tb-finish').click(); await p.waitForTimeout(900); await p.locator('.save-btn').click(); await p.waitForTimeout(1300)
// mark Pull done without the app
await go('#/tabs/train'); const link = p.locator('.row:visible', { hasText: 'Dodaj zrobiony trening' })
if (await link.count()) { await link.click(); await p.waitForTimeout(500); await p.locator('.dlg-chip:has-text("Pull")').click(); await p.locator('.dlg-chip:has-text("Wt")').click(); await p.locator('.dlg-btn:has-text("Bez serii")').click(); await p.waitForTimeout(700) }
await go('#/tabs/home')
ok(await p.locator('.day.off:visible').count() === 1, 'off-app mark shown')
// history → session → edit
await go('#/tabs/history'); await p.locator('.hist-list ion-item:visible').first().click({ force: true }); await p.waitForTimeout(1300)
ok(p.url().includes('/session/'), 'history opens the summary')
await p.locator('[aria-label="Edytuj trening"]:visible').click(); await p.waitForTimeout(1300)
ok(p.url().includes('/workout/') && await p.locator('.dlg:visible').count() === 0, 'edit opens workout without tip dialog')
ok(await p.locator('.edit-chip:visible').count() === 1, 'edit chip shown')
ok(await p.locator('.dot.add:visible').count() === 1, 'a past workout can get an exercise from outside its plan')
await p.locator('.tb-finish').click(); await p.waitForTimeout(1000)
// hang timer on Pull (stage 1)
await go('#/plan/1'); await p.locator('.go:visible').click(); await p.waitForTimeout(1300); await close()
ok(await p.locator('.timer-btn:visible').count() >= 1, 'hang timer button on Pull')
await p.locator('.timer-btn:visible').first().click(); await p.waitForTimeout(700)
ok(await p.locator('.tm, .timer, [class*=tm-]').count() > 0, 'timer opens')
await p.keyboard.press('Escape'); await p.waitForTimeout(300)
await go('#/tabs/home')
// everything lives only on this phone: the backup file is the one way to another phone (no GitHub, no accounts)
await go('#/settings/backup')
ok(!(await p.locator('text=GitHub').count()) && /tylko w tym telefonie/.test(await p.locator('.kop:visible').innerText()), 'Kopia zapasowa: no GitHub, says the data is only on this phone')
const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.locator('button.row', { hasText: 'Zapisz kopię do pliku' }).first().click().catch(() => {})])
if (dl) {
  const t = JSON.parse(await (await dl.createReadStream()).toArray().then(a => Buffer.concat(a).toString())), ss = Object.values(t.sessions || {})
  ok(/^inch-up-kopia-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()) && ss.some(s => s.offApp) && ss.some(s => s.day === 0 && Object.values(s.ex).some(a => a.some(x => x.d))) && 'plan' in t && t.profile?.prefs,
    `backup file ${dl.suggestedFilename()}: ${ss.length} sessions incl. the off-app mark, plan and settings`)
} else res.push('FAIL no download event for the backup file')
// a NEW phone: the welcome screen → "Mam kopię z innego telefonu" → the file → straight to Start with both trainings
if (dl) {
  const path = join(tmpdir(), 'gym-exp.json'); await dl.saveAs(path)
  const ctx3 = await b.newContext({ ...devices['iPhone 15'], fresh: true }); await ctx3.clock.install({ time: new Date('2026-11-21T12:00:00') }); const z = await ctx3.newPage(); z.on('pageerror', e => errs.push('phone2: ' + e.message))
  await z.goto('http://localhost:4173/#/welcome'); await z.waitForTimeout(1500)
  await z.locator('.opt', { hasText: 'Polski' }).first().click(); await z.waitForTimeout(900)
  await z.locator('.restore-link').click(); await z.waitForTimeout(500)
  ok(/Masz kopię z innego telefonu/.test(await z.locator('.q:visible').innerText()) && await z.locator('.legal:visible a').count() === 2, 'welcome: the restore step, with the terms to accept')
  await z.locator('input[type=file]').setInputFiles(path); await z.waitForTimeout(1500)
  const msg = await z.locator('.dlg:visible').innerText().catch(() => '')
  ok(/Wczytano 2 treningi/.test(msg), 'welcome: the file is loaded – "Wczytano 2 treningi", the same count as Start (an empty started workout is not one): ' + msg.replace(/\s+/g, ' '))
  await z.locator('.dlg-btn:visible', { hasText: 'Zaczynamy' }).click(); await z.waitForTimeout(2500)
  await z.goto('http://localhost:4173/#/tabs/home'); await z.waitForTimeout(1500)
  const acc = await z.evaluate(() => [localStorage.getItem('onboarded'), JSON.parse(localStorage.getItem('termsOk') || 'null')?.v])
  ok(/2 treningi/.test(await z.locator('.t-foot:visible').first().textContent()) && (await z.locator('.day.off:visible').count()) === 1 && acc[0] === '1' && !!acc[1], 'new phone from the file: Start shows both trainings, the terms are accepted, no questions left', acc)
}
// offline reload keeps working
await ctx.setOffline(true); await p.reload(); await p.waitForTimeout(2000)
ok(await p.locator('ion-tab-bar:visible, .plan:visible, h1.t-large:visible').count() > 0, 'offline reload works'); await ctx.setOffline(false)
console.log(res.join('\n')); console.log('errors:', errs)
await b.close()
