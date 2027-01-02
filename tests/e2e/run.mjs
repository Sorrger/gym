// Runs the e2e scripts against the built app (npm run build first): starts `vite preview` on :4173,
// runs each script, fails when a script crashes, prints a FAIL line, or reports page errors ("errs [...]").
// npm run e2e            – all scripts
// npm run e2e -- nav add – only these (E2E_JOBS = how many at once, default 4)
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import os from 'node:os'

const here = path.dirname(fileURLToPath(import.meta.url))
const ALL = ['e2e_on', 'keyboard', 'start', 'a11y', 'programs', 'full', 'nav', 'add', 'swap', 'edit2', 'plans', 'edge', 'dl2', 'prefs', 'prog2', 'rec', 'rest', 'restby', 'oldex', 'maxtest', 'terms', 'ban2', 'weight-quick', 'weight-est', 'theme', 'en', 'catalog', 'own', 'howto', 'coachset', 'data', 'workout5', 'modes', 'measures', 'units', 'rescue', 'profile', 'ia', 'features', 'reports', 'noswipe', 'gear', 'numpad', 'comeback', 'free', 'core', 'photos', 'photolock', 'badges']
const only = process.argv.slice(2)
const list = only.length ? only : ALL

// Windows: npx is npx.cmd (needs a shell) and there is no /tmp
const win = process.platform === 'win32'
const server = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], { cwd: path.join(here, '../..'), stdio: 'ignore', shell: win })
const up = async () => { for (let i = 0; i < 60; i++) { try { if ((await fetch('http://localhost:4173/')).ok) return } catch {} await new Promise(r => setTimeout(r, 500)) } throw new Error('preview server did not start') }

function run(name) {
  return new Promise(res => {
    const t0 = Date.now(); let out = ''
    const p = spawn(process.execPath, [path.join(here, name + '.mjs')], { cwd: os.tmpdir(), env: process.env })
    p.stdout.on('data', d => (out += d)); p.stderr.on('data', d => (out += d))
    const kill = setTimeout(() => { out += '\nTIMEOUT'; p.kill('SIGKILL') }, 420e3)
    p.on('close', code => {
      clearTimeout(kill)
      // a known, harmless Ionic race when a script navigates very fast (also ignored by the app's error log)
      const clean = out.replace(/"[^"\n]*'ionPageElement'[^"\n]*",?\s*/g, '')
      const bad = code !== 0 || /^FAIL\b|TIMEOUT/m.test(clean) || /errs?:? \[\s*['"]/.test(clean)
      console.log((bad ? 'FAIL ' : 'ok   ') + name + ' (' + Math.round((Date.now() - t0) / 1000) + ' s)')
      if (bad) console.log(out.split('\n').map(l => '     ' + l).join('\n'))
      res(!bad)
    })
  })
}

// several scripts at once (each has its own browser and phone storage); E2E_JOBS=1 runs them one by one
const JOBS = Math.max(1, +(process.env.E2E_JOBS || 4))
let failed = 0
try {
  await up()
  const queue = [...list]
  await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async () => { while (queue.length) if (!(await run(queue.shift()))) failed++ }))
} finally { if (win) spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' }); else server.kill() }
console.log(failed ? `${failed} of ${list.length} failed` : `all ${list.length} passed`)
process.exit(failed ? 1 : 0)
