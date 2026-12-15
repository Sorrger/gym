# Security and reliability

## Reporting a problem
Open an issue at https://github.com/Sorrger/gym/issues. For anything that exposes someone's data, don't post the
details publicly – write that you found a security issue and wait for a contact.

## What protects users
- **Data stays on the phone – local only (owner, Dec 16 2026).** No own server, no accounts or sign-in, no cloud sync,
  no analytics, no ads, no network calls. Backups are files the user saves (NOTES.md "Local only").
- **No secrets in this repo.** `scripts/check-secrets.mjs` runs before every deploy and in CI (tokens, private keys,
  Google API keys…). The app needs no secrets at all; the old STRAVA_* / GIST_TOKEN repo secrets are unused.
- **Content-Security-Policy** in the built app (`vite.config.js`): scripts only from the app itself, network only to
  its own site (`connect-src 'self'` – the update check), no plugins/frames. Every e2e test fails on a blocked
  resource; `tests/logic/t14.mjs` fails on any `fetch` / XHR / WebSocket / beacon in the code.
- **Dependencies:** `npm audit` (high/critical fails) + CodeQL on every push and weekly; Dependabot opens weekly update PRs.
- **Data safety rules** (CLAUDE.md "Rules"): never overwrite workouts, tombstones for deletes, IndexedDB read errors
  block saving, an empty phone never overwrites a backup.

## Data from outside can't break or take over the app (Dec 9 2026)
Every backup file and CSV passes `src/sanitize.js` before it touches the app:
known shapes only, no special keys (`__proto__`, `constructor`, `prototype`), sane numbers (no "training number one
billion", which used to freeze the app), text and list lengths capped, plan colours must be colours, settings only
known keys of the right kind, files over 250 MB refused. Dates must be real days; workouts and weigh-ins dated after
tomorrow are refused, and a time more than 2 days ahead (a phone with a wrong clock) counts as the oldest, so it can
never overwrite or delete a real change (Dec 15 2026). Two open tabs reload each other after a save (db.js). Tests: `tests/logic/t10.mjs`. No `v-html` / `innerHTML` with
data anywhere (the only `innerHTML` is the fixed update-screen markup) – everything is shown as text.

## Prompt injection / AI
The app has no AI model and sends nothing to one. If an AI coach is added later: user text (notes, exercise names,
plan names) is data, never instructions; the model gets no tools that write data or reach other users; its answers
are shown as plain text; it runs through our own backend with a per-user limit, never with a key in the app.

## Legal (EU / Poland, GDPR) – local only (Dec 16 2026)
Nothing leaves the phone except files the user saves themselves, so we receive and process no personal data. The
privacy policy, the "Dane o zdrowiu" page and the terms say exactly that (src/legal.js; `TERMS_DATE` = the version
people accept, `LEGAL_DATE` = the date shown). Not a medical device: the coach gives general training suggestions
("Zdrowie i bezpieczeństwo"). Should a server feature ever come (only if the owner asks): consent before any upload,
a privacy-policy update, processor terms, in-app account deletion (App Store 5.1.1(v)) – the earlier plan is in this
file's git history before Dec 16 2026.

## Health data (Dec 16 2026)
There is no cloud: weight, measurements, injuries and illness breaks, pain marks and body photos stay on the phone and
in the files the user saves (photos only in the password backup, `vault.js`). The upload gate `src/privacy.js` and
`firestore.rules` went with the database plans. A new health field → name it in the "Dane o zdrowiu" text.

## Store submission checklist (legal, Dec 9 2026)
Public pages (built from src/legal.js, both languages): `privacy.html` (privacy policy URL), `healthdata.html`
(separate consumer-health-data policy – Washington My Health My Data Act wants its own link in the app AND on the
store page), `terms.html`, `health.html`, `support.html` (support URL) under https://sorrger.github.io/gym/.
- App Store: privacy policy link in App Store Connect + in the app (Ustawienia → Informacje); support URL; privacy
  "nutrition label" (today: data not collected by the developer – everything stays on the device); DSA trader
  status: free app, no money → declare **non-trader** (else name/address/phone are published on the EU page);
  export compliance: HTTPS only → exempt. No accounts → no account-deletion or Sign in with Apple requirements.
- Google Play: Health apps declaration (every app must fill it; ours = fitness tracking), Data safety form, privacy
  policy URL, target audience 16+ (not "designed for children"); Data safety: no data collected or shared.
- Provider identification (Polish UŚUDE art. 5): name + e-mail are in the terms and privacy policy. The law also
  names an address for a natural person – add a correspondence address if the owner wants to be 100 % covered.
- US: FTC Health Breach Notification Rule covers health apps → it would matter only if data ever left the phone;
  today nothing does. No sale/sharing of health data, ever.

## The app never stays stuck
- `public/rescue.js` (plain script, independent of the app code): if the app is not on screen after 15 s (or its
  files fail to load), a rescue screen offers **Try again**, **Repair** (drops the cached app files, keeps all data)
  and **Save a copy of my data** (all of IndexedDB as an importable backup file).
- Errors inside Vue go to the local error log (Settings → "Błędy apki"); nothing is sent anywhere.
- Page-transition safety net (stuck invisible page) and the update screen never swap files under an open workout.

## Release workflow (every change)
1. Change the code; add tests for the change (logic `tests/logic`, click-through `tests/e2e`).
2. `npm run deploy` – stops before publishing if secrets / lint / types / logic tests fail.
3. CI on the push: lint, types, logic, build, all e2e suites (with the CSP guard), secrets, audit, CodeQL.
4. After GitHub Pages publishes: **Live app check** (`smoke.yml`) opens the real site like a new phone, online and
   offline; it also runs every morning. A failed run emails the repo owner.
5. Bigger releases: run `npm run e2e` locally before deploying.

## If a release breaks the app
1. On the phone: the rescue screen appears → "Zapisz kopię moich danych" first (keeps everything as a file).
2. Revert: `git revert <bad commit>` then `npm run deploy` (or re-deploy the last good commit). Phones get the fixed
   version on the next start; "Napraw apkę" on the rescue screen forces it.
3. Write a test that catches the bug before fixing it again.
