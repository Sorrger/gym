# Inch Up – data model (local only)

Everything lives **only on the phone** (IndexedDB via `src/db.js`, offline-first). There are no accounts, no sign-in,
no own database and no cloud sync (owner's decision, Dec 16 2026 – NOTES.md "Local only"). The only copy outside the
phone is a **backup file** the user saves (Files / iCloud Drive / AirDrop) and loads on a new phone.

## Rules that every record follows
- **Weights are always kg.** `prefs.units` ('kg' | 'lb') only changes what is shown and typed (`src/units.js`).
- **Version:** `v` on a record = shape version; no `v` = 1. Upgrades are one-way and tolerant (unknown fields are kept)
  and live in `src/schema.js` (`V`, `normSession`). Old app versions must keep working with newer records.
- **Merge (loading a backup file):** newer wins by the record's own time (`updated` / `t`). Deletions are tombstones
  (`del: true` / the `deleted` map), never a missing row – otherwise loading an older file would bring them back.
  Loading never deletes anything.
- **Ids:** workouts `newId()` = base36 start time + `-` + 6 random chars (old ones: time only, imports `imp-…`, off-app
  marks `off…`); exercises `xid` (catalogue `c-…`, own `u-…`, others `x-<slug>`); trainings `plan` key (`push`, `pull`,
  `legs`, `chestback`, `p<i>`).

## Records

| Data | Phone (IndexedDB key) | In the backup file (`inch-up-kopia-DATE.json`) | Time / delete |
| --- | --- | --- | --- |
| Workout | `s:<id>` | `sessions` | `updated`; deleted → `deleted` map (id → time) |
| Deleted workouts | `deleted` | `deleted` | time of delete |
| Plan + own exercises + ids + renames | `plan` | `plan` (`null` = the basic plan) | `t` |
| Profile + settings (`nick`, `info`: sex, level, focus, gym, height, color; `prefs` incl. earned badge steps `prefs.badges`, `goalHits`, `challenges`) | `profile` | `profile` | `updated`; badge steps / goals reached / challenges only ever grow (union) |
| Body weight (per day) | `weights` | `weights` | `t`; `del: true` |
| Measurements (per day) | `measures` | `measures` | `t`; `del: true` |
| Max tests | `maxtests` | `maxtests` | `t`; `del: true` |
| Body photos | `photos` + `ph:<id>` | **only** in the password backup (`.inchup`, `vault.js`) | `t` |

Device-only (localStorage, never in a file): `lang`, `look` cache, `onboarded`, `termsOk`, `lastBackup` / `backupLater`
(the backup reminder, `backupAge.js`), `a2hsHide`, `repSeen`, `storyStyle`, photo lock.

Workout shape (v2): `{ id, v, date, day, plan, ex: { key: [{ w, r?, d, q?, t? }] }, xid: { key: id }, started, finished, updated,
cur?, deload?, noDeload?, offApp?, manual?, swap?, extra?, ss?, notes?, tipped?, pain?… }` (see `src/types.d.ts`).

## Loading a backup file (`dataTools.importBackup`)
- Settings → Kopia zapasowa → "Wczytaj kopię z pliku", or the welcome screen → "Mam kopię z innego telefonu".
- Everything passes `src/sanitize.js` first (known shapes only, sane numbers, no special keys, max 250 MB).
- Workouts, weigh-ins, measurements and max tests are merged per record (newer wins, tombstones stay).
- **A phone with no workouts yet** (a new phone) takes the file's plan, name, "O mnie" and settings even when they are
  older than the welcome answers; a full file without an own plan (`plan: null`) means the basic plan. A phone that
  already has workouts takes them only when the file's are newer. Badge steps are always unioned, and "using the app
  since" (`created`) takes the older date.
- A workouts-only file (no `plan` key – e.g. the old GitHub copy `gym-backup.json`) keeps this phone's plan.
- Password files (`.inchup`, AES-GCM 256 + PBKDF2) also bring the photos.

## The store app later (Capacitor) – still without accounts
The same IndexedDB lives inside the app's own storage, which iOS (iCloud device backup) and Android (Auto Backup) should
copy with the phone – to verify in the store phase; the backup file stays the way between platforms. Details and the plan: NOTES.md "Local only".
