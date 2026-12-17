# Deploy rules (Ф4)

- Rehearsal (Ф5, into the live project while Code.gs still uses the Sheet as its database): `firebase deploy --only functions:api`.
  `pushTick` and `mirror` are exported by `index.js` only when `LTQ_JOBS=on`; do NOT create `server/.env` before the cutover.
- Cutover (Ф6): first switch off the hourly trigger in Code.gs, **make a copy of the Sheet (File → Make a copy)**, then create
  `server/.env` with the line `LTQ_JOBS=on` and deploy everything (`firebase deploy --only functions`).
- Once `mirror` has run, going back to Code.gs on that Sheet is impossible: the mirror overwrites the sheets Code.gs keeps its data in
  (tokens in «Пуши» become hashes, «SRS»/«Игроки»/«Уроки» are rewritten from Firebase). Roll back only from the copy.

# Data import (Ф5, tools in server/tools/)

Offline checks need nothing but Node. The export is made by `exportAll()` in Code.gs (a file in Google Drive); it holds password hashes, login
tokens, FCM tokens and private data — keep it out of the repository, never paste its content anywhere.

- Dry run (counts only, nothing written): `node server/tools/import.js <export.json> --target firestore --project lt-quest-9489c`
- Credentials (once, on the machine that runs it): `gcloud auth application-default login` (the account needs Firestore access in that project),
  `cd server && npm install` (firebase-admin).
- Real import: the same command + `--write` (the Firestore of the rehearsal may hold old test data: add `--wipe` for the very first one — it
  deletes everything in the importer's collections and in `quota` / `lcount`, then writes all). `--project` is required; there is no default.
- Again with a newer export (Ф6 `--diff`): the same command + `--write`: only changed documents are written, things gone from the sheet are
  deleted (in the importer's collections only); with nothing new it writes 0.
- Check: `node server/tools/verify.js <export.json> --target firestore --project lt-quest-9489c --gas tests/gasproc.js` (reads only; (b) needs the
  Code.gs runner of the test folder; without `--gas` only the counts (a) and the mirror comparison (c) run). Prints OK / DIFF lines with paths, no values.
- Tokens get `expires` (= created + 90 days) as a Firestore Timestamp: turn the TTL policy on once:
  `gcloud firestore fields ttls update expires --collection-group=tokens --enable-ttl --project lt-quest-9489c`

## Порядок выкладки Я2 (поля tg/nt)

Сначала сервер (`firebase deploy --only functions`), потом клиент (push в Pages). Клиент, попавший раньше сервера, шлёт старый формат, пока не увидит
маркер `fmt: 2` в ответе, и ничего не теряет. Откат сервера на версию до Я2 после записей Я2 нельзя без обратной миграции. `tools/migrate-tg.js --write` — в тихий час.
