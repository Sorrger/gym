// shared by the e2e scripts: browser start (system Chrome if CHROME is set, else Playwright's own Chromium).
// Every new phone (context) skips the first-start screen, unless it is created with { fresh: true }.
import { chromium } from 'playwright-core'
export async function launch() {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})
  const newContext = b.newContext.bind(b)
  b.newContext = async ({ fresh, a2hs, backup, ...opts } = {}) => {
    const c = await newContext(opts)
    if (!fresh) await c.addInitScript(() => { if (!localStorage.getItem('onboarded')) localStorage.setItem('onboarded', '1') })
    // the iPhone device profile isn't a Home Screen app: hide the "add to Home Screen" hint unless a test asks for it
    if (!a2hs) await c.addInitScript(() => { if (!localStorage.getItem('a2hsHide')) localStorage.setItem('a2hsHide', String(Date.now())) })
    // the same for the backup reminder on Start (shown after 3 workouts without a backup file)
    if (!backup) await c.addInitScript(() => { if (!localStorage.getItem('backupLater')) localStorage.setItem('backupLater', String(Date.now())) })
    // every test also guards the Content-Security-Policy: anything it blocks fails the run
    c.on('page', pg => pg.on('console', m => { if (/Content Security Policy|Refused to (load|connect|execute|apply)/i.test(m.text())) console.log('FAIL CSP: ' + m.text().slice(0, 200)) }))
    return c
  }
  return b
}

/** the app's own number keypad covers the bottom of the screen like a phone keyboard: tap "Gotowe" to put it away */
export async function padDone(p) {
  if (await p.locator('.np-done').count()) { await p.locator('.np-done').dispatchEvent('pointerdown'); await p.waitForTimeout(300) }
}

/** one check: prints "ok …" or "FAIL …" (the runner fails the script on any FAIL line) */
export function expect(cond, msg, got) {
  console.log((cond ? 'ok   ' : 'FAIL ') + msg + (!cond && got !== undefined ? ' – got: ' + (typeof got === 'string' ? got : JSON.stringify(got)) : ''))
  return !!cond
}
