// Firestore security rules (firestore.rules) against the emulator. Runs in CI (.github/workflows/rules.yml):
//   npx firebase-tools emulators:exec --only firestore --project demo-inchup "node tests/rules/rules.test.mjs"
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, serverTimestamp, Timestamp } from 'firebase/firestore'

const env = await initializeTestEnvironment({ projectId: 'demo-inchup', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } })
let n = 0, fails = 0
const t = async (name, p) => { n++; try { await p; console.log('ok  ', name) } catch (e) { fails++; console.log('FAIL', name, e?.message?.slice(0, 200)) } }
const me = env.authenticatedContext('alice').firestore(), other = env.authenticatedContext('bob').firestore(), anon = env.unauthenticatedContext().firestore()
const S = { srv: serverTimestamp() }

await t('owner writes the profile', assertSucceeds(setDoc(doc(me, 'users/alice'), { nick: 'A', prefs: {}, ...S })))
await t('a 500-letter nickname is refused', assertFails(setDoc(doc(env.authenticatedContext('carol').firestore(), 'users/carol'), { nick: 'x'.repeat(500), ...S })))
await t('owner reads the profile', assertSucceeds(getDoc(doc(me, 'users/alice'))))
await t('someone else can\'t read it', assertFails(getDoc(doc(other, 'users/alice'))))
await t('signed out can\'t read it', assertFails(getDoc(doc(anon, 'users/alice'))))
await t('nobody lists all users', assertFails(getDocs(collection(me, 'users'))))
await t('write without server time is refused', assertFails(setDoc(doc(me, 'users/alice'), { nick: 'A', srv: Timestamp.fromMillis(0) })))
await t('owner saves a workout', assertSucceeds(setDoc(doc(me, 'users/alice/sessions/mabc-x1y2z3'), { date: '2026-12-09', ex: { a: [{ w: 50, r: 8, d: true }] }, updated: 1, ...S })))
await t('the same workout again right away is refused (spam)', assertFails(setDoc(doc(me, 'users/alice/sessions/mabc-x1y2z3'), { ex: {}, updated: 2, ...S })))
await new Promise(r => setTimeout(r, 1200))
await t('a deleted workout = tombstone (a moment later)', assertSucceeds(setDoc(doc(me, 'users/alice/sessions/mabc-x1y2z3'), { del: true, updated: 2, ...S })))
await t('owner lists own workouts', assertSucceeds(getDocs(collection(me, 'users/alice/sessions'))))
await t('someone else can\'t list them', assertFails(getDocs(collection(other, 'users/alice/sessions'))))
await t('someone else can\'t write them', assertFails(setDoc(doc(other, 'users/alice/sessions/x'), { ex: {}, ...S })))
await t('a bad workout id is refused', assertFails(setDoc(doc(me, 'users/alice/sessions/a b'), { ex: {}, ...S })))
await t('body weight can\'t be stored (health data stays on the phone)', assertFails(setDoc(doc(me, 'users/alice/weights/2026-12-09'), { kg: 80.4, t: 1, ...S })))
await t('many workouts in a row are fine (different records)', Promise.all([1, 2, 3, 4, 5].map(i => assertSucceeds(setDoc(doc(me, 'users/alice/sessions/m' + i), { date: '2026-12-09', ex: {}, ...S })))))
await t('measurements can\'t be stored', assertFails(setDoc(doc(me, 'users/alice/measures/2026-12-09'), { waist: 82, t: 1, ...S })))
await t('plan in meta', assertSucceeds(setDoc(doc(me, 'users/alice/meta/plan'), { days: [], t: 1, ...S })))
await t('unknown meta doc refused', assertFails(setDoc(doc(me, 'users/alice/meta/whatever'), { x: 1, ...S })))
await t('unknown collection refused', assertFails(setDoc(doc(me, 'users/alice/private/x'), { x: 1, ...S })))
await t('too many fields refused', assertFails(setDoc(doc(me, 'users/alice/sessions/big'), { ex: {}, ...Object.fromEntries(Array.from({ length: 70 }, (_, i) => ['f' + i, i])), ...S })))
await t('a profile with a weight goal or height is refused', assertFails(setDoc(doc(env.authenticatedContext('dave').firestore(), 'users/dave'), { nick: 'D', prefs: { goalKg: 75 }, info: { height: 180 }, ...S })))
await t('a profile without health fields is fine', assertSucceeds(setDoc(doc(env.authenticatedContext('erin').firestore(), 'users/erin'), { nick: 'E', prefs: { units: 'kg' }, info: { color: '#fff' }, ...S })))
await t('a workout with pain marks is refused', assertFails(setDoc(doc(me, 'users/alice/sessions/painy'), { date: '2026-12-09', ex: {}, pain: { a: true }, ...S })))
await t('owner deletes own data (account deletion)', assertSucceeds(deleteDoc(doc(me, 'users/alice/sessions/m1'))))
await t('someone else can\'t delete it', assertFails(deleteDoc(doc(other, 'users/alice/sessions/mabc-x1y2z3'))))

await env.cleanup()
console.log(`${n - fails}/${n} passed`)
process.exit(fails ? 1 : 0)
