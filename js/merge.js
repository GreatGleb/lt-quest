// LT Quest — merging two copies of the progress (2026-12-13)
// The progress is saved WHOLE. A phone + a computer (or an old tab left open since the morning) each hold their own copy:
// the later save used to overwrite the other one — «🔁 15 фраз» in History after 60+ reviewed on the other device.
// Now the server keeps the union of what it has and what comes in (gas/Code.gs mergeProgress_ = this very function),
// and answers with the union when the incoming copy lacked something; the client takes it in (pushProgress, core.js).
// a = the stored copy, b = the incoming one (wins where both have the same thing and nothing tells which is newer).
// Keys: b's first, then a's own → mergeProgress({}, b) is b in the same shape (the server compares them).
// Exported as is to gas/Code.gs (mergeProgress_): plain ES2015, no globals of the site.
function mergeProgress(a, b){
  const obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
  const arr = x => Array.isArray(x) ? x : [];
  const num = x => Number(x) || 0;
  const str = x => x == null ? "" : String(x);
  if (!a || typeof a !== "object") a = {};
  if (!b || typeof b !== "object") b = {};
  // a map key by key: b's keys first; f(x of a, y of b) for keys both have
  const map = (A, B, f) => {
    A = obj(A); B = obj(B);
    const o = {};
    Object.keys(B).forEach(k => { o[k] = k in A ? f(A[k], B[k], k) : B[k]; });
    Object.keys(A).forEach(k => { if (!(k in o)) o[k] = A[k]; });
    return o;
  };
  const o = {};
  Object.keys(b).forEach(k => { o[k] = b[k]; });
  Object.keys(a).forEach(k => { if (!(k in o)) o[k] = a[k]; });
  o.xp = Math.max(num(a.xp), num(b.xp));

  // finished lessons: one entry per finish (date + name); the later «отправлено» / «не отправлено» mark wins
  const sMark = s => str(s.sent) > str(s.unsent) ? str(s.sent) : str(s.unsent);
  const S = new Map(), sKey = s => str(s.date) + "|" + str(s.pack);
  arr(b.sessions).forEach(s => { if (s) S.set(sKey(s), s); });
  arr(a.sessions).forEach(s => { if (!s) return; const k = sKey(s), y = S.get(k); if (!y || sMark(s) > sMark(y)) S.set(k, s); });
  if (a.sessions || b.sessions) o.sessions = [...S.values()].sort((x, y) => str(x.date).localeCompare(str(y.date)));

  // the day log (js/report.js logAct): one entry per answer (time + kind + phrase); s / u = time of «sent» / «unsent»
  const aMark = e => Math.max(num(e.s), num(e.u));
  const E = new Map(), eKey = e => str(e.t) + "|" + str(e.k) + "|" + str(e.tg !== undefined ? e.tg : e.lt);
  arr(b.acts).forEach(e => { if (e) E.set(eKey(e), e); });
  arr(a.acts).forEach(e => { if (!e) return; const k = eKey(e), y = E.get(k); if (!y || aMark(e) > aMark(y)) E.set(k, e); });
  if (a.acts || b.acts) o.acts = [...E.values()].sort((x, y) => str(x.t).localeCompare(str(y.t))).slice(-600);

  // «повторено сегодня»: the bigger count, and never less than the log has for that day / kind
  const perDay = {}, perKind = {};
  arr(o.acts).forEach(e => { perDay[e.d] = (perDay[e.d] || 0) + 1; const K = perKind[e.d] = perKind[e.d] || {}; K[e.k] = (K[e.k] || 0) + 1; });
  if (a.reviews || b.reviews){
    o.reviews = map(a.reviews, b.reviews, (x, y) => Math.max(num(x), num(y)));
    Object.keys(o.reviews).forEach(d => { o.reviews[d] = Math.max(num(o.reviews[d]), perDay[d] || 0); });
  }
  if (a.reviewKinds || b.reviewKinds){
    o.reviewKinds = map(a.reviewKinds, b.reviewKinds, (x, y) => map(x, y, (p, q) => Math.max(num(p), num(q))));
    Object.keys(o.reviewKinds).forEach(d => { const K = o.reviewKinds[d], L = perKind[d] || {};
      if (K && typeof K === "object") Object.keys(K).forEach(k => { K[k] = Math.max(num(K[k]), L[k] || 0); }); });
  }
  // ⏱ active time (js/activetime.js): per tab → per day → per kind; a tab only grows its own numbers → the bigger one
  if (a.timeDev || b.timeDev)
    o.timeDev = map(a.timeDev, b.timeDev, (x, y) => map(x, y, (p, q) => map(p, q, (s, t) => Math.max(num(s), num(t)))));
  if (a.timeArch || b.timeArch)            // days older than 30, all tabs together: day → kind → the bigger number
    o.timeArch = map(a.timeArch, b.timeArch, (x, y) => map(x, y, (s, t) => Math.max(num(s), num(t))));

  // phrases: the copy with more answers
  if (a.sentences || b.sentences)
    o.sentences = map(a.sentences, b.sentences, (x, y) => num(obj(x).ok) + num(obj(x).bad) + num(obj(x).seen) >
                                                          num(obj(y).ok) + num(obj(y).bad) + num(obj(y).seen) ? x : y);
  if (a.packs || b.packs)
    o.packs = map(a.packs, b.packs, (x, y) => { x = obj(x); y = obj(y);
      return Object.assign({}, x, y, {plays: Math.max(num(x.plays), num(y.plays)), best: Math.max(num(x.best), num(y.best)),
                                      last: str(x.last) > str(y.last) ? x.last : y.last}); });
  // words (js/vocab.js): meetings n or [n, e, l] — the copy with more meetings
  const wn = v => typeof v === "number" ? v : num(arr(v)[0]);
  if (a.wstat || b.wstat) o.wstat = map(a.wstat, b.wstat, (x, y) => wn(x) > wn(y) ? x : y);
  // ✍️ words written from memory (js/vocab.js): [time of the last counted answer or mistake, days…] — the later one wins
  if (a.recall || b.recall) o.recall = map(a.recall, b.recall, (x, y) => num(arr(x)[0]) > num(arr(y)[0]) ? x : y);
  // 📌 words for stories (js/pins.js): the later mark / unmark wins, the stories of both copies are kept
  if (a.pins || b.pins) o.pins = map(a.pins, b.pins, (x, y) => { x = obj(x); y = obj(y);
    return Object.assign({}, y, num(x.t) > num(y.t) ? {on: x.on, t: x.t, g: x.g} : {}, {s: map(x.s, y.s, (p, q) => q)}); });
  if (a.words || b.words) o.words = Object.assign({}, obj(a.words), obj(b.words), {read: Math.max(num(obj(a.words).read), num(obj(b.words).read))});
  if (a.attSent || b.attSent) o.attSent = map(a.attSent, b.attSent, (x, y) => y);
  // 🔥 streak / 🎯 goal of the day (as goalMergeLocal, js/streak.js)
  const sa = obj(a.streak), sb = obj(b.streak);
  if (a.streak || b.streak) o.streak = str(sa.last) > str(sb.last) || (str(sa.last) === str(sb.last) && num(sa.count) > num(sb.count)) ? a.streak : b.streak;
  const ga = obj(a.dayGoal), gb = obj(b.dayGoal);
  if (a.dayGoal || b.dayGoal) o.dayGoal = str(ga.day) > str(gb.day) || (str(ga.day) === str(gb.day) && num(ga.done) > num(gb.done)) ? a.dayGoal : b.dayGoal;
  if (a.warmDay || b.warmDay) o.warmDay = str(a.warmDay) > str(b.warmDay) ? a.warmDay : b.warmDay;
  if (a.asks || b.asks) o.asks = Object.assign({}, obj(a.asks), obj(b.asks),
    {imports: Math.max(num(obj(a.asks).imports), num(obj(b.asks).imports)), sent: Math.max(num(obj(a.asks).sent), num(obj(b.asks).sent))});
  return o;
}
