// Small helpers, 1:1 with gas/Code.gs (same names without the trailing «_»).
const crypto = require('crypto');
const str = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const sha = s => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
const uuid = () => crypto.randomUUID();
// Code.gs throws Error(text) → {error: text}; the client shows the text to the player
const fail = msg => { throw new Error(msg); };
// id of an appended row (games, reports, requests…): UTC time first → all() (byte order of ids) lists them oldest first
const seqId = () => new Date().toISOString() + '-' + crypto.randomBytes(3).toString('hex');
module.exports = { str, sha, uuid, fail, seqId };
