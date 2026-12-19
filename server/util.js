// Small helpers, 1:1 with gas/Code.gs (same names without the trailing «_»).
const crypto = require('crypto');
const str = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const sha = s => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
const uuid = () => crypto.randomUUID();
// Code.gs throws Error(text) → {error: text}; the client shows the text to the player
// Я4d: fail(text, code, vars) — the error also carries a stable `code` (+ `vars`): a new client (fmt 2) gets them and shows its own text
const fail = (msg, code, vars) => { const e = new Error(msg); if (code) e.ltq = { code, vars }; throw e; };
// the same for an answer that is RETURNED, not thrown: {error, code, vars} (app.js strips code / vars for an old client)
const failAns = (msg, code, vars) => vars ? { error: msg, code, vars } : { error: msg, code };
// id of an appended row (games, reports, requests…): UTC time first → all() (byte order of ids) lists them oldest first
const seqId = () => new Date().toISOString() + '-' + crypto.randomBytes(3).toString('hex');
module.exports = { str, sha, uuid, fail, failAns, seqId };
