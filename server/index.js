// Cloud Functions entry (rehearsal deploy: firebase deploy --only functions:api — the jobs below are NOT exported unless LTQ_JOBS=on; region europe-central2 — ПЛАН-РЕФАКТОР.md В4).
// api: POST {path, token, body} as text/plain (no CORS preflight), JSON answer, always HTTP 200 — as Apps Script did.
const { onRequest } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { defineString } = require('firebase-functions/params');
const admin = require('firebase-admin');
const { makeApp } = require('./app');
const { sendJson } = require('./zip');
const { firestoreStore } = require('./store/firestore');
const { pushTickAt } = require('./routes/push');
const { pushMsg } = require('./push');
const { buildSheets, writeSheets, sheetsRest } = require('./mirror');

admin.initializeApp();
const store = firestoreStore(admin.firestore());
const app = makeApp(store);

exports.api = onRequest({ region: 'europe-central2', cors: true, maxInstances: 10 }, async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  if (req.method === 'GET') { res.json({ ok: true, app: 'lt-quest' }); return; }
  const raw = typeof req.body === 'string' ? req.body : req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body || {});
  try { await sendJson(req, res, await app.handle(raw)); }
  catch (e) { console.error(e); res.status(503).send('unavailable'); }
});

// JOBS GUARD: pushTick and mirror are exported ONLY when LTQ_JOBS=on (firebase reads server/.env at deploy time). Without it a deploy
// of the rehearsal (Ф5) would send real pushes twice and overwrite the Google Sheet that Code.gs still uses as its database.
// Ф6 (cutover) creates server/.env with the line LTQ_JOBS=on — see DEPLOY.md. Never create that file before.
if (process.env.LTQ_JOBS === 'on') {
// 🔔 reminders: every hour send what is due (Code.gs pushTick; the trigger there must be OFF before this one is deployed — Ф6, or
// everybody gets two). A data-only message (sw.js shows the notification itself), same fields as Code.gs pushMsg_. The default
// service account of the function sends (no key to keep). An FCM error goes to pushTickAt, which maps it (dead token → delete).
exports.pushTick = onSchedule({ schedule: 'every 60 minutes', region: 'europe-central2', timeoutSeconds: 300, concurrency: 1, maxInstances: 1 }, async () => {
  const r = await pushTickAt(store, Date.now(), (fcm, data) => admin.messaging().send(pushMsg(fcm, data)), m => console.log(m));
  console.log('🔔 ' + JSON.stringify({ sent: r.sent, waited: r.waited, deleted: r.deleted, retry: r.retry }));
});

// 🪞 mirror: once a night (03:00 Warsaw; a manual run = «Run now» of the job in Cloud Scheduler) copy the data into the old Google
// Sheet — see mirror.js. The sheet must be shared («Editor») with the function's service account; SHEET_ID = the id from its URL.
// Do NOT deploy it before the move (Ф6): until then Code.gs writes the same sheets.
const SHEET_ID = defineString('SHEET_ID');
exports.mirror = onSchedule({ schedule: '0 3 * * *', timeZone: 'Europe/Warsaw', region: 'europe-central2', timeoutSeconds: 300, memory: '512MiB', concurrency: 1, maxInstances: 1 }, async () => {
  const { GoogleAuth } = require('google-auth-library');   // already here: firebase-admin depends on it (package.json lists it too)
  const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
  const sheets = await buildSheets(store);
  const r = await writeSheets(sheetsRest(async () => (await auth.getAccessToken())), SHEET_ID.value(), sheets);
  console.log('🪞 mirror: ' + r.sheets + ' sheets, ' + r.rows + ' rows');
});
}
