# Inch Up – data model (ready for the database)

Everything lives on the phone first (IndexedDB, offline-first). The cloud is a copy that phones sync with.
Today the cloud is the user's own secret GitHub Gist; next it is **Firebase (Firestore + Authentication)**.

## Rules that every record follows
- **Weights are always kg.** `prefs.units` ('kg' | 'lb') only changes what is shown and typed (`src/units.js`).
- **Version:** `v` on a record = shape version; no `v` = 1. Upgrades are one-way and tolerant (unknown fields are kept)
  and live in `src/schema.js` (`V`, `normSession`). Old app versions must keep working with newer records.
- **Merge:** newer wins by the record's own time (`updated` / `t`). Deletions are tombstones (`del: true` / `deleted` map),
  never a missing row – otherwise another phone brings the record back.
- **Ids:** workouts `newId()` = base36 start time + `-` + 6 random chars (old ones: time only, imports `imp-…`, off-app marks `off…`);
  exercises `xid` (catalogue `c-…`, own `u-…`, others `x-<slug>`); trainings `plan` key (`push`, `pull`, `legs`, `chestback`, `p<i>`).

## Records (today → Firestore)
Owner's decision (Dec 9 2026): **health data never goes to our cloud.** Everything uploaded passes
`src/privacy.js forCloud()` (strips `pain` from workouts; goal / weight goal / calories / breaks from prefs; sex /
height / focus from the profile; weight badges) and `firestore.rules` refuses the same fields again.

| Data | Phone (IndexedDB key) | Today in the Gist | Firestore path | Time / delete |
| --- | --- | --- | --- | --- |
| Workout | `s:<id>` | gym-backup.json `sessions` | `users/{uid}/sessions/{id}` | `updated`; tombstone doc `{ del: true, updated }` |
| Deleted workouts | `deleted` (id → time) | gym-backup.json `deleted` | same docs as above (`del: true`) | time of delete |
| Plan + own exercises + ids + renames | `plan` | gym-plan.json | `users/{uid}/meta/plan` | `t` |
| Profile + preferences (+ `info`: name, level, focus, gym, height, color; `prefs.badges` earned badge steps `{ 'ladder:step': date }`, `prefs.goalHits`, `prefs.challenges`) | `profile` | gym-profile.json | `users/{uid}` (badges may move to `users/{uid}/meta/badges` if the profile doc grows) | `updated`; badge steps are only ever added (union on merge) |
| Body weight (per day) | `weights` | gym-weights.json (user's own gist) | **never** – health data stays on the phone | `t`; `del: true` |
| Measurements (per day) | `measures` | gym-measures.json (user's own gist) | **never** – health data stays on the phone | `t`; `del: true` |
| Body photos | `photos` + `ph:<id>` | never | **never** (only the user's password backup file) | `t` |

Workout shape (v2): `{ id, v, date, day, plan, ex: { key: [{ w, r?, d, q?, t? }] }, xid: { key: id }, started, finished, updated,
cur?, deload?, noDeload?, offApp?, manual?, swap?, extra?, ss?, notes?, tipped?, hr?… }` (see `src/types.d.ts`).

## Why Firebase for the start (checked Nov 26 2026)
- Spark plan is free with no card: Firestore 1 GiB, 50k reads / 20k writes / 20k deletes a day, Auth with Google and
  Apple sign-in (up to 50k monthly users). Our upload rhythm (`cloud.js nextDelay`: ~2-5 writes per workout) fits
  thousands of active users.
- Free projects are not paused (Supabase Free pauses a project after a week without activity – bad for a small live app).
- The web config (apiKey, projectId…) is public by design; access is guarded by Security Rules → nothing secret in this repo.
- Downsides: Cloud Functions need the Blaze plan (card, still a free quota) – needed later for deleting accounts
  server-side; vendor lock-in is limited because all cloud calls go through `src/sync.js` + `cloud.js`.

## Security rules (`firestore.rules`, tested in CI by `.github/workflows/rules.yml` + `tests/rules/rules.test.mjs`)
The real file is `firestore.rules` (owner only, no listing users, `srv == request.time` on every write, id formats,
field limits, sane body weight, only known collections and meta docs). The sketch below was the first draft:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
      match /{col}/{doc} {
        allow read, write: if request.auth != null && request.auth.uid == uid
          && col in ['sessions', 'meta'];  // (draft; the real file has no weights / measures)
      }
      match /private/{doc} { allow read, write: if false; } // server only
    }
  }
}
```

## Sync plan
1. Sign-in (Google / Apple) → `uid`. Local data stays; the first sync uploads it (or merges with what the account has – never overwrite).
2. Pull: `where('srv', '>', lastPull)` per collection (`srv` = server timestamp written on every save → a wrong phone clock can't win).
3. Push: only records changed since the last push (the store already knows them: `saveNow` / `changes`).
4. Tombstones older than a year can be dropped by the server once every device synced after them.
5. Several accounts on one phone: one IndexedDB store per uid (`createStore('gym-' + uid, 'keyval')`) – only in `src/db.js`.
6. Delete account: delete `users/{uid}` with all sub-collections (Cloud Function) + the local wipe that exists today.

## Readiness check (Dec 3 2026)
Ready:
- Every record type has its own merge rule (`updated` / `t` + tombstones) – per-record sync can reuse them as they are.
- All cloud calls go through `src/sync.js` (files) and `src/cloud.js` (workout backup); swap these two for Firestore.
- Ids: sessions `newId()`, exercise ids in `xid`, plan keys, account `uid`; records carry `v`.
- Account data (profile + prefs) lives in one record; device-only things stay in localStorage (look, lang, onboarded,
  repSeen, storyStyle, lastBackup) and are NOT synced on purpose.
To do with the database:
1. `sync.js`: add per-record calls (`putRecord(kind, id, data)`, `pullSince(kind, t)`) next to the file calls; cloud.js keeps
   its upload rhythm (`nextDelay`) and calls them instead of one big gist file.
2. First sign-in: adopt this phone's `uid` (or the account's), upload everything, then keep IndexedDB as the offline cache.
3. Several accounts on one phone: `db.js` → idb-keyval `createStore('gym-' + uid, 'keyval')`; move keys only with a
   copy kept (like `sessions-v1`).
4. CSP in vite.config.js: add the Firebase hosts to connect-src (`firestore.googleapis.com`, `identitytoolkit.googleapis.com`,
   `securetoken.googleapis.com`) and the sign-in frame host to frame-src.
5. Legal texts (`src/legal.js`, updated Dec 9 2026: all health data listed, GitHub Pages hosting, consumer-rights note): at the switch describe the server, ask consent before the first upload of health data.

## Readiness check (Dec 9 2026)
Done since Dec 3: `firestore.rules` + emulator tests in CI; `firebase.json`; every phone-level call (share files /
text, downloads, vibration, keep-awake) goes through `src/files.js` (one place for Capacitor plugins).
Still to do at the switch (needs the Firebase project = the owner's Google account):
1. Create the project (Spark), enable Auth (Google + Apple), deploy `firestore.rules`.
2. `src/auth.js` (new): sign-in / sign-out / `onUser(uid)`; web = Firebase JS SDK popup/redirect, store app =
   `@capacitor-firebase/authentication` (popups don't work inside the app's WebView).
3. `sync.js` per-record `putRecord` / `pullSince` (srv), first sign-in merge, then CSP hosts (vite.config.js).
4. Consent screen before the first upload (weight, measurements, injuries = health data, GDPR art. 9) + legal.js.
5. Delete account: the app can delete its own docs (rules allow the owner) → no paid Cloud Function needed at the
   start; App Store requires in-app account deletion.
