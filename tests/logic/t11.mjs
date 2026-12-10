// English coverage: every fixed Polish text the app can show (templates, t() calls, dialog/toast texts in views)
// must have an English entry or pattern. The Polish text is the key (gettext style); i18nScan.mjs collects them.
// Text with {{ }} inside is tried with a few sample values; at least one must translate fully.
import { scan } from './i18nScan.mjs'
import { fileURLToPath } from 'node:url'
const { i18n } = await import('./b.mjs')
let fails = 0, n = 0
const ok = (c, m, extra) => { n++; if (!c) { fails++; console.log('FAIL', m, extra ?? '') } else console.log('ok  ', m) }
i18n.setLang('en', false); await i18n.loadLang('en')
const SAMPLES = ['', '7', '12.03', '2,5', 'kg', 'Push', 'odznak', 'W tym roku', 'początkiem roku', ' w tym okresie', ' albo twarz / odcisk']
const fills = s => { let out = [s]; while (out[0].includes('\u0001')) out = out.flatMap(x => SAMPLES.map(v => x.replace('\u0001', v))); return out }
const done = s => { const o = i18n.tr(s); return o !== s && !/[ąćęłńóśźż]/i.test(o) }
// the same in English, or Polish on purpose (the language picker shows both names)
const SAME = new Set(['Inch Up', 'min', 'Plan', 'GitHub', 'Minimum', 'Push', 'Język · Language', 'Cheat day', 'kcal', 'Import'])
const all = scan(fileURLToPath(new URL('../..', import.meta.url)))
ok(all.size > 500, 'i18n scan finds the UI texts', all.size)
for (const [s, f] of all) if (!SAME.has(s)) ok(fills(s).some(done), 'English for: ' + s.replaceAll('\u0001', '{}').slice(0, 80), f)
i18n.setLang('pl', false)
globalThis.T11 = { n, fails }
