# Deploy rules (Ф4)

- Rehearsal (Ф5, into the live project while Code.gs still uses the Sheet as its database): `firebase deploy --only functions:api`.
  `pushTick` and `mirror` are exported by `index.js` only when `LTQ_JOBS=on`; do NOT create `server/.env` before the cutover.
- Cutover (Ф6): first switch off the hourly trigger in Code.gs, **make a copy of the Sheet (File → Make a copy)**, then create
  `server/.env` with the line `LTQ_JOBS=on` and deploy everything (`firebase deploy --only functions`).
- Once `mirror` has run, going back to Code.gs on that Sheet is impossible: the mirror overwrites the sheets Code.gs keeps its data in
  (tokens in «Пуши» become hashes, «SRS»/«Игроки»/«Уроки» are rewritten from Firebase). Roll back only from the copy.
