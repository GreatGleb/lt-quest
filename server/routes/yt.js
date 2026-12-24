// 🎬 The queue of YouTube videos → chapters. The admin adds a link on the site; a program on his laptop (server/tools/yt/worker.py) asks once
// a minute for work, makes the lessons and hands them in; they arrive 🔒 private, the admin publishes them.
//   yt/queue   {jobs: [{id, vid, course, status, step, pct, msg, title, doubts: [{tg, why, at}], lessons: [ids], tries, created, updated}]}   newest last, ≤ MAX
//        status: queued (nobody took it) | working | done | error
//   yt/worker  {hash: sha256 of the laptop's key, made ISO, seen ISO}   one laptop; a new key switches the old one off
// The key opens ONLY yt-next / yt-status / yt-lessons / yt-done. Two reads per question of the laptop (≈ 3000 a day, free up to 50 000).
const crypto = require('crypto');
const { str, sha, fail } = require('../util');
const A = require('./auth'), L = require('./lessons');
const { LANGS } = require('../langs');
const MAX = 40, MAX_TRIES = 3, SEEN_EVERY = 4 * 60000;
const onlyAdmin = me => { if (!A.isAdmin(me)) fail('только для админа', 'admin_only'); };
const now = () => new Date().toISOString();
const queue = async s => { const d = await s.get('yt', 'queue'); return d && Array.isArray(d.jobs) ? d.jobs : []; };
const save = (t, jobs) => t.set('yt', 'queue', { jobs });
// the id of the video in any usual link (watch, youtu.be, shorts, live, embed) or a bare id; else ''
function videoId(link) {
  link = str(link, 500);
  if (/^[\w-]{11}$/.test(link)) return link;
  let u; try { u = new URL(/^https?:\/\//i.test(link) ? link : 'https://' + link); } catch (e) { return ''; }
  const h = u.hostname.replace(/^(www|m|music)\./, '');
  const id = h === 'youtu.be' ? u.pathname.split('/')[1]
    : h === 'youtube.com' || h === 'youtube-nocookie.com' ? (u.pathname === '/watch' ? u.searchParams.get('v') : (/^\/(?:shorts|live|embed)\/([^/]+)/.exec(u.pathname) || [])[1]) : '';
  return /^[\w-]{11}$/.test(id || '') ? id : '';
}

// ---------- the admin ----------
async function ytAdd(t, me, link) {
  onlyAdmin(me);
  const vid = videoId(link); if (!vid) fail('это не ссылка на видео YouTube', 'yt_bad_link');
  if (!Object.hasOwn(LANGS, t.course)) fail('неизвестный курс', 'course_unknown');
  let jobs = await queue(t);
  if (jobs.some(j => j.vid === vid && j.course === t.course)) fail('это видео уже есть в списке', 'yt_dup');
  if (jobs.length >= MAX) {
    const i = jobs.findIndex(j => j.status === 'done'); if (i < 0) fail('очередь полна', 'yt_full');
    jobs.splice(i, 1);
  }
  const job = { id: 'y' + Date.now().toString(36) + crypto.randomBytes(2).toString('hex'), vid, course: t.course, status: 'queued', step: '', pct: 0, msg: '', title: '',
    doubts: [], lessons: [], tries: 0, created: now(), updated: now() };
  jobs.push(job); await save(t, jobs);
  return { job };
}
async function ytJobs(s, me) {
  onlyAdmin(me);
  const jobs = await queue(s), w = await s.get('yt', 'worker');
  return { jobs: jobs.slice().reverse(), worker: w ? { made: w.made, seen: w.seen || '' } : null };
}
async function ytRetry(t, me, id) {
  onlyAdmin(me);
  const jobs = await queue(t), j = jobs.find(x => x.id === String(id)); if (!j) fail('задание не найдено', 'yt_no_job');
  if (j.status !== 'error') fail('повторить можно только после ошибки', 'yt_not_error');
  Object.assign(j, { status: 'queued', step: '', pct: 0, msg: '', tries: 0, updated: now() }); await save(t, jobs);
  return { job: j };
}
async function ytRemove(t, me, id) {   // out of the list only: the lessons stay
  onlyAdmin(me);
  const jobs = await queue(t); await save(t, jobs.filter(x => x.id !== String(id)));
  return { ok: true };
}
async function ytKey(t, me) {   // shown once; only its hash is kept
  onlyAdmin(me);
  const key = 'ytw_' + crypto.randomBytes(24).toString('hex');
  await t.set('yt', 'worker', { hash: sha(key), made: now(), seen: '' });
  return { key };
}

// ---------- the laptop ----------
async function worker(t, key) {
  const w = await t.get('yt', 'worker');
  if (!w || typeof key !== 'string' || sha(key) !== w.hash) fail('неверный ключ ноутбука', 'yt_bad_key');
  return w;
}
// an unfinished job first (the laptop was switched off in the middle), then the oldest new one. wait = why the laptop cannot work now
async function ytNext(t, b) {
  const w = await worker(t, b.key), jobs = await queue(t);
  if (!w.seen || Date.now() - Date.parse(w.seen) > SEEN_EVERY) await t.set('yt', 'worker', Object.assign(w, { seen: now() }));
  let j, dirty = false;
  while ((j = jobs.find(x => x.status === 'working') || jobs.find(x => x.status === 'queued'))) {
    if (j.tries < MAX_TRIES) break;
    Object.assign(j, { status: 'error', msg: j.msg || 'остановилось 3 раза подряд', updated: now() }); dirty = true;
  }
  const wait = str(b.wait, 20);
  if (j && wait) { if (j.step !== wait) { j.step = wait; j.updated = now(); dirty = true; } }
  else if (j) { Object.assign(j, { status: 'working', step: 'start', tries: j.tries + 1, updated: now() }); dirty = true; }
  if (dirty) await save(t, jobs);
  return { job: j && !wait ? { id: j.id, vid: j.vid, course: j.course } : null };
}
async function mine(t, b) {
  await worker(t, b.key);
  const jobs = await queue(t), j = jobs.find(x => x.id === String(b.id) && x.status === 'working');
  if (!j) fail('задание не найдено', 'yt_no_job');   // removed on the site → the laptop stops
  return { jobs, j };
}
async function ytStatus(t, b) {
  const { jobs, j } = await mine(t, b);
  if (b.step) j.step = str(b.step, 20);
  if (typeof b.pct === 'number') j.pct = Math.max(0, Math.min(100, Math.round(b.pct)));
  if (b.title) j.title = str(b.title, 120);
  if (b.error) Object.assign(j, { status: 'error', msg: str(b.error, 300) });
  j.updated = now(); await save(t, jobs);
  return { ok: true };
}
// a few lessons at a time (a request is ≤ 400 KB); t is scoped to the course and the translation language of the request
async function ytLessons(t, b) {
  const { jobs, j } = await mine(t, b);
  if (j.course !== t.course) fail('урок не того курса', 'yt_course');
  if (!Array.isArray(b.lessons) || !b.lessons.length || b.lessons.some(l => !l || !Array.isArray(l.sentences) || !l.sentences.length || l.sentences.some(s => !Array.isArray(s.yt) || s.yt[0] !== j.vid)))
    fail('нужен список уроков этого видео', 'lesson_list_needed');
  const id = A.ADMINS[0], u = await t.get('users', id), me = { id, nick: u && u.nick || id };
  // access is not set: a new lesson is private, one sent again keeps what the admin chose
  const packs = b.lessons.map(l => { const x = Object.assign({}, l); delete x.private; delete x.id; return x; });
  // adminImport finds an existing lesson by its name: a chapter of ANOTHER video with the same title must not be overwritten
  const names0 = new Set(packs.map(p => p.pack)), titles = new Set(packs.map(p => p.chapter && p.chapter.title).filter(Boolean));
  const same = (await L.lessons(t, me)).filter(l => names0.has(l.pack) || (l.chapter && titles.has(l.chapter.title)));
  const heads = same.filter((l, i) => names0.has(l.pack) || same.findIndex(x => x.chapter && l.chapter && x.chapter.title === l.chapter.title) === i);
  for (const l of heads) if (!(await L.lesson(t, l.id, me)).sentences.some(x => x.yt && x.yt[0] === j.vid)) fail('глава с таким названием уже есть', 'yt_title');
  const r = await L.adminImport(t, me, packs, false);
  if (r.errors.length) throw new Error(r.errors[0].pack + ': ' + r.errors[0].error);
  const names = new Set(r.added.concat(r.updated, r.unchanged));
  const got = (await L.lessons(t, me)).filter(l => names.has(l.pack)).map(l => l.id);
  j.lessons = [...new Set((j.lessons || []).concat(got))]; j.updated = now(); await save(t, jobs);
  return { ids: got };
}
async function ytDone(t, b) {
  const { jobs, j } = await mine(t, b);
  if (!j.lessons.length) fail('нет уроков', 'yt_lesson');
  const doubts = (Array.isArray(b.doubts) ? b.doubts : []).slice(0, 60).filter(d => d && typeof d === 'object')
    .map(d => ({ tg: str(d.tg, 200), why: str(d.why, 200), at: Math.max(0, Math.floor(Number(d.at) || 0)) }));
  Object.assign(j, { status: 'done', step: '', pct: 100, msg: '', doubts, updated: now() }); await save(t, jobs);
  return { ok: true };
}
module.exports = { videoId, ytAdd, ytJobs, ytRetry, ytRemove, ytKey, ytNext, ytStatus, ytLessons, ytDone };
