// Logic tests (coach, store, stats, prefs, weight, records, English) in plain node:
// bundle src with esbuild, stub IndexedDB and Vue's runtime. Run: npm test
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const here = path.dirname(fileURLToPath(import.meta.url))
const r = p => path.join(here, p)
execSync(`npx esbuild ${r('entry.mjs')} --bundle --format=esm --platform=node --inject:${r('shim.mjs')} --alias:idb-keyval=${r('idb.mjs')} --alias:vue=${r('vue.mjs')} --outfile=${r('b.mjs')} --log-level=error`, { stdio: 'inherit' })
// quiet: only failures and the total (VERBOSE=1 prints every passing check too)
if (!process.env.VERBOSE) { const log = console.log; console.log = (...a) => { if (!(typeof a[0] === 'string' && /^ok\b/.test(a[0]))) log(...a) } }
await import('./t.mjs')
await import('./t2.mjs')
await import('./t3.mjs')
await import('./t4.mjs')
await import('./t5.mjs')
await import('./t6.mjs')
await import('./t7.mjs')
await import('./t8.mjs')
await import('./t9.mjs')
await import('./t10.mjs')
await import('./t11.mjs')
await import('./t12.mjs')
await import('./t13.mjs')
await import('./t14.mjs')
await import('./t15.mjs')
const { T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15 } = globalThis
const n = T1.n + T2.n + T3.n + T4.n + T5.n + T6.n + T7.n + T8.n + T9.n + T10.n + T11.n + T12.n + T13.n + T14.n + T15.n, fails = T1.fails + T2.fails + T3.fails + T4.fails + T5.fails + T6.fails + T7.fails + T8.fails + T9.fails + T10.fails + T11.fails + T12.fails + T13.fails + T14.fails + T15.fails
console.log(`\n${n - fails}/${n} passed`)
process.exitCode = fails ? 1 : 0
