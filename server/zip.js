// Sends a JSON answer gzipped when the client takes it: traffic from the functions to the players is paid from the first byte (Europe),
// and a phone gets a big answer (`state`, `lessons`) sooner. Small answers go as they are: gzip would save nothing there.
const zlib = require('zlib');
const MIN = 1024;
const takesGzip = h => String(h || '').toLowerCase().split(',').some(p => { const [n, ...q] = p.trim().split(/\s*;\s*/); return n === 'gzip' && !q.some(x => /^q=0(\.0*)?$/.test(x)); });
async function sendJson(req, res, ans) {
  const raw = Buffer.from(JSON.stringify(ans), 'utf8');
  res.set('Content-Type', 'application/json; charset=utf-8');
  res.vary('Accept-Encoding');
  if (raw.length < MIN || !takesGzip(req.headers['accept-encoding'])) { res.send(raw); return; }
  const z = await new Promise(ok => zlib.gzip(raw, { level: 6 }, (e, b) => ok(e ? null : b)));
  if (z) res.set('Content-Encoding', 'gzip');
  res.send(z || raw);
}
module.exports = { sendJson, takesGzip, MIN };
