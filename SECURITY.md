# Security and reliability

## Reporting a problem
Open an issue at https://github.com/Sorrger/gym/issues. For anything that exposes someone's data, don't post the
details publicly – write that you found a security issue and wait for a contact.

## What protects users
- **Data stays on the phone.** No own server, no analytics, no ads. Optional backup goes to the user's own secret Gist.
- **No secrets in this repo.** `scripts/check-secrets.mjs` runs before every deploy and in CI. Strava/GitHub secrets
  live only in GitHub Actions secrets; the GitHub token the user pastes stays on their phone.
- **Content-Security-Policy** in the built app (`vite.config.js`): scripts only from the app itself, network only to
  GitHub (backup). Every e2e test fails on a blocked resource. A new service (e.g. Firebase) must be added there.
- **Dependencies:** `npm audit` (high/critical fails) + CodeQL on every push and weekly; Dependabot opens weekly update PRs.
- **Data safety rules** (CLAUDE.md "Rules"): never overwrite workouts, tombstones for deletes, IndexedDB read errors
  block saving, an empty phone never overwrites a backup.

## Data from outside can't break or take over the app (Dec 9 2026)
Every backup file, CSV, cloud copy (and later database record) passes `src/sanitize.js` before it touches the app:
known shapes only, no special keys (`__proto__`, `constructor`, `prototype`), sane numbers (no "training number one
billion", which used to freeze the app), text and list lengths capped, plan colours must be colours, settings only
known keys of the right kind, files over 30 MB refused. Dates must be real days; workouts and weigh-ins dated after
tomorrow are refused, and a time more than 2 days ahead (a phone with a wrong clock) counts as the oldest, so it can
never overwrite or delete a real change (Dec 15 2026). Two open tabs reload each other after a save (db.js). Tests: `tests/logic/t10.mjs`. No `v-html` / `innerHTML` with
data anywhere (the only `innerHTML` is the fixed update-screen markup) – everything is shown as text.

## The database (Firestore, when accounts arrive) – `firestore.rules`, tested in CI
- Only the signed-in owner reads/writes `users/{uid}/…`; nobody can list users; unknown collections are closed.
- Server time on every write (`srv`), ids and dates in fixed formats, field counts, text lengths and body weight limited.
- Spam: the same record at most once a second; sign-in only with Google / Apple (no throw-away e-mail accounts);
  at the switch also turn on **App Check** (App Attest on iPhone, Play Integrity on Android, reCAPTCHA Enterprise on
  the web) so only the real app can call the database, and a **budget alert**. On the free Spark plan nobody can run
  up a bill – the worst case is the daily quota, which App Check protects.
- Owner accounts: 2-step sign-in on GitHub, Google (Firebase) and Apple Developer; nobody else gets project access.

## Prompt injection / AI
The app has no AI model and sends nothing to one. If an AI coach is added later: user text (notes, exercise names,
plan names) is data, never instructions; the model gets no tools that write data or reach other users; its answers
are shown as plain text; it runs through our own backend with a per-user limit, never with a key in the app.

## Legal (EU / Poland, GDPR) – what changes with cloud accounts
Today nothing leaves the phone except the user's own optional GitHub copy and files they save, so we process no
personal data. With Firebase accounts (only workouts, plan, ordinary settings, nickname, e-mail – never health data):
1. Legal basis: providing the service the user signs up for (GDPR art. 6(1)(b)) – no consent checkbox for the
   workouts themselves. At sign-up: confirm 16+, link to the terms + privacy policy (updated before launch),
   say plainly what goes to the account and that health data and photos stay on the phone.
2. No health-data consent is needed because no health data is collected (art. 9 not triggered). Residual risk:
   workout notes are free text, and some US state laws (Washington MHMDA) read "fitness" broadly – the privacy policy
   and the separate "Dane o zdrowiu" page cover that (no sale, no sharing, deletion on request).
3. Privacy policy update before launch: Firebase/Google as processor (accept the Firebase data processing terms in
   the console), EU location (`europe-central2` Warsaw), retention (until the account is deleted), the user's rights.
4. In-app account deletion that removes the cloud data too (App Store 5.1.1(v), Google Play, GDPR art. 17).
5. Store forms: App Store privacy labels (identifiers + "fitness" workouts, linked to the user, not for tracking),
   Google Play data safety + health apps declaration.
6. Not a medical device: the coach gives general training suggestions (already in "Zdrowie i bezpieczeństwo").

## Health data never goes to our cloud (owner's decision, Dec 9 2026 – `src/privacy.js`, tests t10)
The cloud (future Firebase) gets workouts, the plan and ordinary settings only. Weight, measurements, calories,
injury/illness breaks, pain marks, sex/height/goal, weight badges and body photos stay on the phone – no consent
switch, no exceptions. Every upload goes through `forCloud(kind, data)`, every download through `fromCloud`; `firestore.rules` refuses the
same fields again (no weights / measures collections, no health keys in the profile, no `pain` in workouts).
This keeps us out of GDPR art. 9 health-data processing, the Washington MHMDA and the FTC health-breach rule for
the cloud. Residual: workout notes are free text – the privacy policy asks not to write health details there.
A new health field in the app → add it to `HEALTH` in privacy.js (and to the "Dane o zdrowiu" text).

## Store submission checklist (legal, Dec 9 2026)
Public pages (built from src/legal.js, both languages): `privacy.html` (privacy policy URL), `healthdata.html`
(separate consumer-health-data policy – Washington My Health My Data Act wants its own link in the app AND on the
store page), `terms.html`, `health.html`, `support.html` (support URL) under https://sorrger.github.io/gym/.
- App Store: privacy policy link in App Store Connect + in the app (Ustawienia → Informacje); support URL; privacy
  "nutrition label" (today: data not collected by the developer – everything stays on the device); DSA trader
  status: free app, no money → declare **non-trader** (else name/address/phone are published on the EU page);
  export compliance: HTTPS only → exempt; with accounts: in-app account deletion (5.1.1(v)), Sign in with Apple
  next to Google.
- Google Play: Health apps declaration (every app must fill it; ours = fitness tracking), Data safety form, privacy
  policy URL, target audience 16+ (not "designed for children"), account deletion link once accounts exist.
- Provider identification (Polish UŚUDE art. 5): name + e-mail are in the terms and privacy policy. The law also
  names an address for a natural person – add a correspondence address if the owner wants to be 100 % covered.
- US: FTC Health Breach Notification Rule covers health apps → if a cloud database is ever breached, notify users
  (and the FTC). No sale/sharing of health data, ever.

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
