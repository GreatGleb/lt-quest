// Cloud Functions entry (deploy: firebase deploy --only functions; region europe-central2 — ПЛАН-РЕФАКТОР.md В4).
// api: POST {path, token, body} as text/plain (no CORS preflight), JSON answer, always HTTP 200 — as Apps Script did.
const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const { makeApp } = require('./app');
const { firestoreStore } = require('./store/firestore');

admin.initializeApp();
const app = makeApp(firestoreStore(admin.firestore()));

exports.api = onRequest({ region: 'europe-central2', cors: true, maxInstances: 10 }, async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  if (req.method === 'GET') { res.json({ ok: true, app: 'lt-quest' }); return; }
  const raw = typeof req.body === 'string' ? req.body : req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body || {});
  try { res.json(await app.handle(raw)); }
  catch (e) { console.error(e); res.status(503).send('unavailable'); }
});
