# Inch Up – personal gym app (PWA on iPhone)

Short version, loaded every session. **Details, history and the reasons behind every feature are in `NOTES.md`** –
`grep -n "<topic>" NOTES.md` before changing a feature; add detailed notes there, keep this file short.

## User
- Owner: GitHub `Sorrger`, iPhone 16, home-screen web app, no Mac.
- Writes Polish, fast, with typos. **Reply in Polish, short, non-technical**; step-by-step when they must do something on the phone.
- Wants things finished: build, test, deploy, update notes – don't hand work back.
- **Don't change the training plan unless asked.** Never put the user's body data (weights, measurements) into the repo.

## Ship
- **Work on `main` only – never create other branches** (user, Dec 9 2026).
- Live: https://sorrger.github.io/gym/ (Pages from `main`, folder `/docs` = build output, never edit by hand).
- `npm run deploy` = secrets check + lint + typecheck + logic tests → build → commit docs → push. Phone updates on next open (src/updater.js).
- Cloud session: `npm ci` first. Commit only src/tests/notes yourself (`git checkout -- docs; git clean -fdq docs` before), then `npm run deploy`.
- Pages stuck on an old build: `gh api -X POST repos/Sorrger/gym/pages/builds`.

## Check (cheap on tokens, still everything)
- `npm test` – logic tests (~1500, 6 s; t11 = English for every UI text). Prints only failures + "n/n passed" (`VERBOSE=1` for all).
- `npm run build` then `npm run e2e` – Playwright suites, 4 at once (`E2E_JOBS`), ~6 min. Prints one line per suite, full output only for a failing one. `npm run e2e -- free comeback` = only those. System Chrome: `CHROME=/usr/bin/google-chrome`.
- `npm run check` = lint + typecheck + logic + build + e2e.
- Read only FAIL lines. Re-run a single failing suite before digging. Known harmless: Ionic "ionPageElement" race (filtered).
- **Writing tests:** e2e use `expect(cond, msg, got)` from tests/e2e/lib.mjs (no console.log dumps, no screenshots); pin the clock (`ctx.clock.install`) when data is dated; logic tests in tests/logic/t*.mjs (`ok(cond, msg)`), t7 = whole-chain lifter simulation. Every feature gets a logic test; UI flows an e2e assertion.
- CI: `.github/workflows/test.yml` (logic + e2e), `security.yml`, `smoke.yml` (live site). Failures email the owner – keep them green.

## Stack
Vite + Vue 3 + Ionic Vue (ios mode), hash router, IndexedDB via idb-keyval (`src/db.js`), Chart.js (lazy), vite-plugin-pwa (`src/sw.js`, no auto skipWaiting). Polish UI is the source; English = DOM translation via `src/i18n-en.js` (EN dict + PATTERNS, most specific first) – **every new Polish UI string needs an entry**.

## Map (where things live)
- Plan & exercises: `plan.js` (PLAN, ranges `rangeOf`, INC/ASSISTED/HARDER, `RENAMED`+`migrateNames`, own plan `customPlan.js`/`applyPlan`, ready programs + interview `programs.js`, `FREE = -1` = `PLAN[-1]` array PROPERTY for workouts without a plan), `catalog.js` (~1000 exercise combinations), `muscles.js` (MUSCLES – add every new exercise).
- Workouts: `store.js` (state, per-workout IndexedDB `s:<id>`, prefill, startSession, `markRamp` stamps `ramp`/`rng`), `schedule.js` (suggestion, skip, rotation, past workouts), `sessionEdit.js` (swap, extras, supersets, notes), `cycle.js` (deload, pull-up stages).
- Coach: `coach.js` (double progression, live advice, big-jump rule, range rebase), `offday.js` (one weak workout / breaks ignored), `comeback.js` + `injury.js` (ramps after time off, injury, illness), `gear.js` (available weights, bar floor), `prefs.js` (all settings, defaults = owner's behaviour).
- Numbers: `stats.js` (one strength rule `gainsOf`, records via `recordRule.js`, `extraGroups`, `weekGoal`/`weekAvg`), `strengthLevel.js` (level vs body weight), `report.js` + `story.js` (monthly/yearly + share images), `weight.js` (pace, calories, protein, cheat days), `measures.js`, `photos.js` (progress photos, phone only).
- Data (local only, DATA_MODEL.md): `dataTools.js` (backup file export, `importBackup` – Kopia and the welcome screen's "Mam kopię z innego telefonu"), `backupAge.js` (one backup-reminder rule, 14 days), `vault.js` (password backup incl. photos), `csv.js`, `wipe.js`, `schema.js`, `legacyCleanup.js` (deletes the old GitHub token). Security workflow: SECURITY.md (CSP `connect-src 'self'` in vite.config.js).
- Screens: `src/views/` (WorkoutView + `workout/` composables, settings/, progress/), animations `src/anim/` (rig + library; audit tools in tests/anim/).

## Rules that bit before
- **Local only (owner, Dec 16 2026):** no accounts, sign-in, own database, cloud sync or network calls (CSP `connect-src 'self'`,
  t14 checks). The backup file is the only copy outside the phone – no server/cloud feature unless the owner asks (NOTES "Local only").
- Never lose workout data: `state.loadError` blocks saves (an unreadable profile is never replaced either); loading a backup file only merges; deletes are tombstones; **every edit of a finished workout must move `updated`**.
- Offline first, no external runtime deps.
- Dark-mode scoped CSS: `.ion-palette-dark .x {}` – never `:global(.ion-palette-dark) .x`, never `prefers-color-scheme`.
- Tab pages draw their own big header (no Ionic collapse headers); own page transition `pageAnim.js`.
- Ionic keeps pages alive under the next one: route-param pages keep their last valid params.
- `prefsData()` = JSON copy before IndexedDB (reactive arrays can't be cloned).
- Code comments in English, only what the code doesn't say; history goes to NOTES.md.
- Long histories: read-only stats loop over `sortedRaw()` (plain objects) and records use `prevSets()`/`addPrev()` –
  never compare every set with every earlier set (6 years of data froze Start for 19 s, NOTES "Edge-case review").
- **One number everywhere:** never count sets / workouts / tonnes / minutes / records / strength in a screen – use
  `metrics.js` (definitions), `stats.periodTotals` / `recordsBetween` / `gainsOf` (queries), `workoutShare.workoutNumbers`
  (one workout); `tests/logic/t13.mjs` checks every screen path gives the same number (NOTES "One number everywhere").
- **Design system (Dec 16 2026, t15 checks):** font sizes from the scale 11/12/13/15/16/17/20/22/28/34 (big numbers
  excepted), weights 400–800 in 100s; corners only `var(--r-lg|md|sm|btn|ctl)` (the radius setting + skins must reach them);
  every switcher = the one segmented control in theme.css; a card-like box outside `.card` gets class `surface` (skins);
  small controls get `hit` (44 pt tap area); text on `var(--accent)` uses `var(--on-accent)`; pictograms outline (filled =
  glyphs, status, selected tab). NOTES "Design consistency".
- Outside data: times > 2 days ahead count as oldest, dates must be real days (sanitize.js); odd weigh-ins
  (`oddDates`) stay out of every weight number.

## Open (next steps, details in NOTES.md "NEXT STEPS"/"TODO")
Store app (Capacitor, still local only – plan in NOTES "Local only"), watch data (Health/Health Connect, on the phone), business. User still has to delete repo secrets STRAVA_CLIENT_ID / STRAVA_CLIENT_SECRET / GIST_TOKEN, the GitHub token of the old backup (and the gist if they want), and revoke the Strava app (Strava removed Dec 3 2026).
