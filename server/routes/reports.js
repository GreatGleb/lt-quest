// report / day-report — 1:1 with saveReport_ / saveDayReport_ of gas/Code.gs. The rows of the human-facing sheets are kept as
// documents with the same columns (RAW texts: the sheet writer of the Ф4 mirror applies the cell_ guard «'» before = + - @).
//   games/<seq>      the sheet «Игры»   {at ISO, nick, userId, pack, level, acc (pct/100), correct, answered, mins, weak (joined « | »)}
//   reports/<seq>    the sheet «Отчёты» {at ISO, nick, userId, pack, text ≤ 20000}
//        <seq> = seqId() (UTC time + random): all() lists oldest first, same id in games and reports of one report.
//   rids/<id>        {list: [last 50 rids of the player]} — a repeated rid writes nothing («duplicate»)
//   dayreports/<id>:<day>  the sheet «Отчёты за день» {key «id|day», day, nick, userId, lessons, pct (fraction), mins, xp,
//        sent 'да'|'нет', text ≤ 45000, created (first write), at (last write)} — ONE per player × day, overwritten
// (games / reports / dayreports are per course: «games-pl» etc., see ../course.js; rids shared)
// «сыграно» +1 (report with lessonId) goes through lessons.addPlay in the same transaction.
const { str, fail, seqId } = require('../util');
const L = require('./lessons');

async function saveReport(t, me, b) {
  const g = b.game || {};
  const rid = str(b.rid, 60);
  let seen = [];
  if (rid) {
    const d = await t.get('rids', me.id);
    seen = d && Array.isArray(d.list) ? d.list : [];
    if (seen.indexOf(rid) >= 0) return { ok: true, duplicate: true };
  }
  const id = seqId(), at = new Date().toISOString(), pack = str(b.pack, 80);
  const weak = str((g.weak || []).join(' | '), 2000);
  await t.set('reports', id, { at, nick: me.nick, userId: me.id, pack, text: str(b.text, 20000) });
  await t.set('games', id, { at, nick: me.nick, userId: me.id, pack, level: str(b.level, 5), acc: (Number(g.pct) || 0) / 100,
    correct: Number(g.correct) || 0, answered: Number(g.answered) || 0, mins: Number(g.mins) || 0, weak });
  if (b.lessonId) await L.addPlay(t, b.lessonId);
  if (rid) { seen.push(rid); await t.set('rids', me.id, { list: seen.slice(-50) }); }
  return { ok: true };
}
async function saveDayReport(t, me, b) {
  const day = str(b.day, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) fail('bad day');
  const id = me.id + ':' + day, old = await t.get('dayreports', id), at = new Date().toISOString();
  await t.set('dayreports', id, { key: me.id + '|' + day, day, nick: me.nick, userId: me.id, lessons: Number(b.lessons) || 0,
    pct: (Number(b.pct) || 0) / 100, mins: Number(b.mins) || 0, xp: Number(b.xp) || 0, sent: b.sent ? 'да' : 'нет',
    text: str(b.text, 45000), created: old && old.created || at, at });
  return { ok: true };
}
module.exports = { saveReport, saveDayReport };
