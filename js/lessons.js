// LT Quest — lessons: add / load / delete, plain text → story lesson, JSON parsing

// ---------- lessons ----------
function metaOf(L){ return {id:L.id, emoji:lessonEmoji(L), pack:L.pack, level:L.level, score:L.score, author:L.author, count:L.sentences.length, created:L.created||"", plays:0, story:!!L.story,
  access: L.private ? "private" : "public", ...(hasVideo(L) ? {yt: true} : {}), ...(L.ntLang ? {ntLang: L.ntLang} : {}), ...(L.chapter ? {chapter: {...L.chapter}} : {}), ...(L.chLevel ? {chLevel: L.chLevel} : {})}; }
// guest: only the guest's own lessons stay in this browser (🌐 published ones come from the server at every start)
const saveGuestLessons = () => store.set(ckey("ltq_packs"), lessons.filter(l => !l.remote).slice(0, 100));
// A new lesson is 🔒 private (only its author sees it) unless raw.private === false (✅ «сразу опубликовать»).
// Level: the chapter's (chLevel) → the declared A1–C2 → automatic; the score is always automatic.
// Я8 (N5): the translation language of a new lesson. When the lesson says it itself it wins: an explicit `ntLang`, or the shape of its
// phrases ({ru} → ru; a pair with an interface-language code («en») → that code). Otherwise (tg/nt, which names no language) — the interface language, as before.
function packNtLang(raw){
  const ok = c => typeof c === "string" && /^[a-z]{2,3}$/.test(c);
  if (raw && ok(raw.ntLang)) return raw.ntLang;
  const s = raw && Array.isArray(raw.sentences) && raw.sentences.find(x => x && typeof x === "object");
  if (s && s.nt === undefined){
    if (typeof s.ru === "string" && s.ru !== "") return "ru";
        const c = Object.keys(s).find(k => ok(k) && k !== "tg" && k !== "nt" && k !== CURRENT_COURSE && typeof s[k] === "string" && s[k] !== "" && (typeof I18N !== "undefined" && I18N.langs[k]));
    if (c) return c;
  }
  return null;
}
async function addLesson(raw){
  const nt = packNtLang(raw) || uiNtLang();
  if (CLOUD){
    const r = await call("add-lesson", {pack: {...raw, private: raw.private !== false}, ntLang: nt});
    const L = r.lesson; lessonCache[L.id] = L;
    if (!lessons.some(x=>x.id===L.id)) lessons.unshift({...metaOf(L), ...(nt !== "ru" ? {ntLang: nt} : {})});   // Я6: the server knows ntLang from the request
    return {lesson:L, duplicate:r.duplicate};
  }
  const ex = lessons.find(x=>!x.remote && sentKey(x)===sentKey(raw) && hasVideo(x) === hasVideo(raw) && lessonNt(x) === nt);
  if (ex) return {lesson:ex, duplicate:true};
  const auto = assessLevel(raw.sentences), decl = String(raw.level||"").toUpperCase();
  // i18n-ignore: author:"я" is the stored author of a guest lesson (data, compared by isMine / archMine), not a text
  const L = {...raw, id:"g"+Date.now().toString(36), author:"я", declaredLevel: raw.level||"", created:new Date().toISOString(), ...auto,
    level: raw.chLevel || (CEFR.includes(decl) ? decl : auto.level),
    ...(nt !== "ru" ? {ntLang: nt} : {})};   // Я6: the translation language of the lesson (no key = ru)
  delete L.count; delete L.private;
  lessons.unshift(L); saveGuestLessons();
  return {lesson:L, duplicate:false};
}
async function loadLesson(meta){
  if (meta.sentences) return meta;
  const B = BUILTIN.find(b => b.id === meta.id);    // a lesson of the site itself (content/<course>/<ntLang>/builtin.js): never on the server
  if (B) return B;
  if (lessonCache[meta.id]) return lessonCache[meta.id];
  const r = await call("lesson", {id: meta.id});
  return lessonCache[meta.id] = r.lesson;
}
// where to show a loader for `parent`: in a lesson row — inline at the end of its grey info line (nothing moves);
// elsewhere — a status line at the bottom of `parent`
function statusBox(parent){
  if (!parent) return null;
  const info = parent.classList.contains("pk") && parent.querySelector(":scope > div .muted");
  if (info){
    let s = info.querySelector(":scope > .ld-inline");
    if (!s){ s = document.createElement("span"); s.className = "ld-inline"; info.appendChild(s); }
    return s;
  }
  let b = parent.querySelector(":scope > .ldbox");
  if (!b){ b = document.createElement("div"); b.className = "ldbox"; parent.appendChild(b); }
  return b;
}
// the pressed «Играть» / ↻ / ↺ / ▶ itself: after 0.5 s a spinner in it (disabled); back as it was on an error.
// While it loads, another tap on it does nothing.
const SPIN_DELAY = 500;
function btnSpin(btn){
  let t = 0;
  return {
    on(){ clearTimeout(t); btn.dataset.loading = "1"; t = setTimeout(() => { btn.classList.add("spinning"); btn.setAttribute("aria-busy", "true"); btn.setAttribute("aria-disabled", "true"); }, SPIN_DELAY); },
    // ↺ in the phone «⋯» menu: it stayed open for the spinner; done / failed → close it (the ↻ retry is in the row)
    off(){ clearTimeout(t); if (btn.closest(".pk-menu") && typeof closeMore === "function") closeMore(); delete btn.dataset.loading; btn.classList.remove("spinning"); btn.removeAttribute("aria-busy"); btn.removeAttribute("aria-disabled"); }
  };
}
async function playLesson(meta, fresh, box, btn){
  const att = attemptsFor(meta);
  if (!fresh && att.length === 1) return resumeAttempt(att[0].aid);
  if (!fresh && att.length > 1) return openAttempts(meta);
  if (btn && btn.dataset.loading) return;           // a second tap while it loads
  const sp = btn && btnSpin(btn);
  try {
    // the warm-up (review.js) is picked while the lesson loads; it never fails the lesson
    const [L, warm] = await withLoader(box || $("#homeSave"), t("words.lessons.otkryvayuUrok"), () => Promise.all([loadLesson(meta), pickWarmup(meta)]),
      sp ? {quiet: true, onTry: sp.on, onFail: sp.off} : {});
    if (sp) sp.off();
    if (!$("#play").classList.contains("hidden")) return;   // already playing something else meanwhile
    if (chapterOf(meta) && meta.level) L.level = meta.level;   // a chapter lesson has the chapter's level
    closeAttempts(); startGame(L, null, warm);
  }
  catch(e){ if (sp) sp.off(); toast("⚠️ "+esc(e.message)); }
}
// i18n-ignore: "я" = the stored author of a guest lesson (data)
const isMine = l => AUTH ? String(l.author||"").toLowerCase() === AUTH.nick.toLowerCase() : (l.author === "я" && !l.remote);
// 👤 author of a lesson in the list: a chip; mouse over it or a tap shows who that is (one floating tip, #auTip).
// ✓ LT Quest — a lesson of the site itself (built-in); 🛡 — the admin (the server marks byAdmin; my own lessons when I am
// the admin, also before the new server); anyone else — a player.
const isSiteLesson = l => !!l && BUILTIN.some(B => B.id && B.id === l.id);
function authorRole(l){
  if (isSiteLesson(l)) return "site";
  if (l.byAdmin || (CLOUD && ADMIN && isMine(l))) return "admin";
  return "player";
}
function authorChip(l){
  const role = authorRole(l), me = isMine(l) && role !== "site";
  const name = role === "site" ? "LT Quest" : String(l.author || "") || "?";
  const tip = role === "site" ? t("words.lessons.urokOtSamogoSayta")
    : role === "admin" ? (me ? t("words.lessons.etoTyAdminLt") : t("words.lessons.adminLtQuestAvtor"))
    : me ? (CLOUD ? t("words.lessons.etoTyAvtorUroka") : t("words.lessons.etoTyUrokHranitsya")) : t("words.lessons.igrokAvtorUroka");
  const mark = role === "site" ? ` <i class="au-ck" aria-hidden="true">✓</i>` : "";
  return `<span class="au au-${role}" role="button" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(name + " — " + tip.replace(/^\S+ /, ""))}">${role === "admin" ? "🛡 " : ""}${esc(name)}${mark}</span>`;
}
function auTipShow(el){
  const tip = $("#auTip");
  tip.textContent = el.dataset.tip; tip.classList.add("on"); tip._for = el;
  const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  const x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  const above = r.top - h - 8 >= 8;
  tip.style.left = x + "px"; tip.style.top = (above ? r.top - h - 8 : r.bottom + 8) + "px";
  tip.classList.toggle("below", !above);
}
function auTipHide(){ const tip = $("#auTip"); if (tip){ tip.classList.remove("on"); tip._for = null; } }
// one set of listeners for every chip (the list is redrawn often): hover with a mouse, a tap / Enter toggles it;
// the tap never plays the lesson or folds the chapter it sits in
document.addEventListener("pointerover", e => { const a = e.target.closest && e.target.closest(".au"); if (a && e.pointerType === "mouse") auTipShow(a); });
document.addEventListener("pointerout", e => { const a = e.target.closest && e.target.closest(".au");
  if (a && e.pointerType === "mouse" && !a.contains(e.relatedTarget) && $("#auTip")._for === a && !a._pinned) auTipHide(); });
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest(".au");
  document.querySelectorAll(".au").forEach(x => { if (x !== a) x._pinned = false; });
  if (!a){ auTipHide(); return; }
  e.stopPropagation(); e.preventDefault();
  if ($("#auTip")._for === a && a._pinned){ a._pinned = false; auTipHide(); } else { a._pinned = true; auTipShow(a); }
}, true);
document.addEventListener("keydown", e => {
  const a = e.target.closest && e.target.closest(".au");
  if (a && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); e.stopPropagation(); a.click(); }
  else if (e.key === "Escape" && $("#auTip").classList.contains("on")) auTipHide();
}, true);
// scrolling: the tip follows its chip; the chip off the screen (or gone with a redrawn list) → the tip goes
function auTipFollow(){
  const a = $("#auTip")._for; if (!a) return;
  const r = a.getBoundingClientRect();
  if (!a.isConnected || r.bottom < 0 || r.top > innerHeight || !r.width) auTipHide(); else auTipShow(a);
}
addEventListener("scroll", auTipFollow, {passive: true});
addEventListener("resize", auTipFollow);
// who may publish / hide / delete a lesson: its author or the admin (cloud); a guest — only the own local lessons (delete)
const canManage = l => CLOUD ? (isMine(l) || ADMIN) && !String(l.id||"").startsWith("g") && l.id !== "starter" && !isSiteLesson(l) : isMine(l) && !isSiteLesson(l);
async function deleteLesson(l){ return lessonsAccess([l], "delete", l.pack); }
// 🌐 publish / 🔒 hide / 🗑 delete lessons (one lesson or a whole chapter: `name` is what the question shows)
const ACCESS_ASK = {
  publish: (name, n) => t("words.lessons.opublikovatEgoUvidyatSmogut", {n: n > 1 ? t("words.lessons.glavu", {name, count: tn("words.lessons.urokov", n)}) : t("words.lessons.urok", {name})}),
  hide: (name, n) => t("words.lessons.skrytSpiskeUrokovUvidish", {n: n > 1 ? t("words.lessons.glavu2", {name}) : t("words.lessons.urok", {name}), n2: n > 1 ? t("words.lessons.onaStanetLichnoy") : t("words.lessons.onStanetLichnym"), n3: n > 1 ? t("words.lessons.ee") : t("words.lessons.ego")}),
  delete: (name, n) => t("words.lessons.udalit", {n: n > 1 ? t("words.lessons.glavu", {name, count: tn("words.lessons.urokov", n)}) : t("words.lessons.urok", {name}), CLOUD: CLOUD ? t("words.lessons.bazy") : ""})
};
// before 🔒 / 🗑 the server counts the OTHER players who have it (gas/Code.gs lessonsUsage_, sheet _use)
const ADMIN_TG = "https://t.me/GreatGleb";
function usageText(use, action, n, html){
  if (!use) return "";
  const it = n > 1 ? t("words.lessons.glava") : t("words.lessons.urok2"), its = n > 1 ? t("words.lessons.ee") : t("words.lessons.ego"), pl = k => `${tn("words.lessons.igrokov", k)}`;
  const mark = action === "hide" ? t("words.lessons.skrytAvtorom") : t("words.lessons.udalenAvtorom");
  const lines = [];
  if (use.attempts) lines.push(t("words.lessons.nezakonchennyhPopytkahOni", {pl: pl(use.attempts), it, its}));
  if (use.done) lines.push(t("words.lessons.ostanetsyaProydenoRanee", {pl: pl(use.done), it, mark}));
  if (!lines.length) return html ? "" : t("words.lessons.seychasEstTolkoTebya", {it});
  const tg = html ? `<a href="${ADMIN_TG}" target="_blank" rel="noopener">t.me/GreatGleb</a>` : "t.me/GreatGleb";
  lines.push(t("words.lessons.ubratPolnostyuNapishiAdminu", {tg}));
  return html ? lines.map(esc).join("<br>").replace(esc(tg), tg) : "\n\n" + lines.join("\n");
}
async function lessonsAccess(list, action, name){
  const ids = list.map(l=>l.id);
  let use = null;
  if (CLOUD && action !== "publish"){
    try { use = await withLoader($("#homeSave"), t("words.lessons.proveryayuKogoEstUrok"), () => call("lessons-usage", {ids}), {wait:false}); }
    catch(e){ use = null; }                         // an old server / no connection → ask without the numbers
  }
  const foreignCont = action === "publish" && list.some(l => isContinuation(l) && chKeyOwner(l.chapter.base) !== (AUTH ? AUTH.nick.toLowerCase() : ""));
  if (!confirm(ACCESS_ASK[action](name, list.length) + usageText(use, action, list.length, false)
    + (foreignCont ? t("words.lessons.etoProdolzhenieChuzhoyGlavy") : ""))) return false;
  try {
    if (CLOUD){
      const r = await withLoader($("#homeSave"), action === "delete" ? t("words.lessons.udalyayu") : t("words.lessons.menyayuDostup"),
        () => call("lessons-access", {ids, action}));
      const done = new Set(r.done || []);
      if (action === "delete") lessons = lessons.filter(x=>!done.has(x.id));
      else lessons.forEach(x => { if (done.has(x.id)) x.access = action === "hide" ? "private" : "public"; });
      done.forEach(id => delete lessonCache[id]);
      if (action === "delete") markArchived([...done], "deleted", Object.fromEntries(list.map(l => [l.id, {author: l.author, title: l.pack}])));   // my copy → «🗑 ты удалил урок»
      const info = usageText(use, action, list.length, true);
      if ((r.errors||[]).length) toast("⚠️ " + esc(serverMsg(r.errors[0])) + (r.errors.length > 1 ? t("words.lessons.esche", {length: r.errors.length-1}) : ""));
      else if (info) toast(`✅ ${action === "hide" ? t("words.lessons.skryto") : action === "delete" ? t("words.lessons.udaleno") : t("words.lessons.opublikovano")}.<br>${info}`);
    } else {
      const ids = new Set(list.map(l=>l.id));
      lessons = lessons.filter(x=>!ids.has(x.id));
      saveGuestLessons(); guestGone(list);
    }
    renderLessons();
    return true;
  } catch(e){ toast("⚠️ "+esc(e.message)); return false; }
}

// ---- lessons hidden / deleted by their author, that I started or finished ----
// ARCH: id → "hidden" | "deleted" (server: state.archived, guest: lessons-status). An unfinished attempt is played to the
// end from its own copy; a finished one stays in «✅ Пройдено ранее» as a grey line, not playable, outside chapters/locks.
// ARCH[id] = {why, author?, title?} (task 9: the server also says WHO — gas/Code.gs archivedOf_, sheet _deleted).
// The answers are MERGED (several asks: state, the guest's lessons-status, the dictionary's unknown ids).
// A guest's own deleted lessons (id g…) are kept in localStorage ltq_gone (the server never knew them).
let ARCH = {};
const archTexts = () => ({hidden: t("words.lessons.archHidden"), deleted: t("words.lessons.archDeleted")});
const archSelfTexts = () => ({hidden: t("words.lessons.archSelfHidden"), deleted: t("words.lessons.archSelfDeleted")});
const archivedInfo = id => { const a = id && ARCH[id]; return !a ? null : typeof a === "string" ? {why: a} : a; };   // (an old plain "why" too)
const archivedWhy = id => { const a = archivedInfo(id); return (a && a.why) || ""; };
// i18n-ignore: "я" = the stored author of a guest lesson (data)
const archMine = a => !!a && (a.author === "я" || (AUTH && String(a.author || "").toLowerCase() === AUTH.nick.toLowerCase()));
// the same words everywhere (dictionary, «Пройдено ранее», attempts, results): who did it, if it was me
// deleted not by its author: the owner of the chapter it continued (task 8) or the admin
const archByTexts = () => ({owner: t("words.lessons.archByOwner"), admin: t("words.lessons.archByAdmin")});
const archText = id => { const a = archivedInfo(id); return !a ? "" : a.why === "deleted" && archByTexts()[a.by] ? archByTexts()[a.by] : (archMine(a) ? archSelfTexts() : archTexts())[a.why]; };
function setArchived(list){ (list || []).forEach(x => { if (x && x.id && !lessons.some(l => l.id === x.id))
  ARCH[x.id] = {why: x.why, ...(x.author ? {author: x.author, title: x.title || "", ...(x.by ? {by: x.by} : {})} : (ARCH[x.id] && ARCH[x.id].author ? {author: ARCH[x.id].author, title: ARCH[x.id].title} : {}))}; }); }
function markArchived(ids, why, extra){ ids.forEach(id => { if (!lessons.some(l => l.id === id)) ARCH[id] = {why, ...(extra && extra[id] || {})}; }); }
// a guest deleted an own lesson: remember it (its id g… is unknown to the server)
function guestGone(list){
  const g = store.get(ckey("ltq_gone"), {});
  list.forEach(l => { if (String(l.id || "").startsWith("g")) g[l.id] = {why: "deleted", author: "я", title: l.pack}; });   // i18n-ignore: stored guest author (data)
  store.set(ckey("ltq_gone"), g); setArchived(Object.entries(g).map(([id, x]) => ({id, ...x})));
}
// ask the server what happened to these ids (guest and logged-in alike; one ask per id per visit)
const archAsked = new Set();
async function askArchived(ids){
  ids = [...new Set(ids)].filter(id => /^L[0-9a-z]{4,}$/.test(id || "") && !archAsked.has(id) && !lessons.some(l => l.id === id));
  if (!ids.length || !CLOUD_URL) return false;
  ids.forEach(id => archAsked.add(id));
  try { setArchived((await call("lessons-status", {ids}, 8000)).archived); return true; }
  catch(e){ ids.forEach(id => archAsked.delete(id)); return false; }    // no connection → ask again next time
}
// the ids a guest has played / started that are not in the list → ask the server what happened to them
async function guestArchived(){
  guestGone([]);                                   // the guest's own deleted lessons (this browser)
  const ids = [];
  (progress.sessions || []).forEach(s => ids.push(s.lessonId || ""));
  AT.attempts.forEach(a => ids.push(a.key || ""));
  await askArchived(ids);
}
// «✅ Пройдено ранее» lines: finished (progress.sessions) archived lessons; a chapter = one line «пройдено k из n»;
// not shown when a visible lesson has the same name again (re-imported / published again)
function archivedLines(){
  const by = {}, visible = new Set(lessons.map(l => l.pack));
  (progress.sessions || []).forEach(s => {
    const why = archivedWhy(s.lessonId);
    if (!why || visible.has(s.pack)) return;
    const x = by[s.lessonId] = by[s.lessonId] || {id: s.lessonId, pack: s.pack, why, best: 0, date: ""};
    x.best = Math.max(x.best, s.pct || 0); if (String(s.date) > x.date) x.date = String(s.date);
  });
  const groups = {}, out = [];
  Object.values(by).forEach(x => {
    const m = CH_RE.exec(x.pack || ""), key = m ? "c|" + m[1] + "|" + m[3] : "l|" + x.id;
    let g = groups[key];
    if (!g){ g = groups[key] = {title: m ? m[1] : x.pack, n: m ? +m[3] : 0, items: [], date: ""}; out.push(g); }
    g.items.push(x); if (x.date > g.date) g.date = x.date;
  });
  out.forEach(g => { g.why = g.items.every(x => x.why === "deleted") ? "deleted" : "hidden"; g.best = Math.max(...g.items.map(x => x.best)); });
  return out.sort((a, b) => b.date.localeCompare(a.date));
}
// ---- plain Lithuanian text → story lesson (machine translation via Google) ----
const looksLikeJson = raw => /^\s*(```|\{|\[)/.test(raw) || raw.includes('"sentences"');
function splitStory(text){
  const lines = text.replace(/\r/g,"").split("\n").map(x=>x.trim()).filter(Boolean);
  let title = "";
  if (lines.length > 1 && lines[0].length <= 60 && !/[.!?…]["»”)]*$/.test(lines[0])) title = lines.shift();
  const body = lines.join(" ");
  const parts = body.match(/[^.!?…]+[.!?…]+["»”)]*|[^.!?…]+$/g) || [];
  const all = parts.map(s=>s.trim()).filter(s=>/\p{L}/u.test(s));
  return { title, sents: all.slice(0, CH_MAX_SENTS), total: all.length };   // a long text becomes a chapter (chapters.js)
}
async function gtranslate(lines){
  let r;
  try { r = await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=" + LANG.translateCode + "&tl=" + (UI_LANG === CURRENT_COURSE ? "ru" : UI_LANG) + "&dt=t&q=" + encodeURIComponent(lines.join("\n"))); }
  catch(e){ throw new Error(t("words.lessons.netSvyaziGoogleTranslate")); }
  if (!r.ok) throw new Error(t("words.lessons.googleTranslateOtvetil", {status: r.status}));
  const d = await r.json();
  return (d[0]||[]).map(x=>x[0]).join("").split("\n").map(s=>s.trim());
}
async function packFromText(text){
  const {title, sents, total} = splitStory(text);
  if (sents.length < 2) throw new Error(t("words.lessons.nuzhnoHotyaBy2"));
  // up to CH_MAX_SENTS sentences: translated 20 at a time (one GET request must stay short)
  let nt = [];
  for (let i = 0; i < sents.length; i += 20){
    const part = sents.slice(i, i+20);
    let tr = await gtranslate(part);
    if (tr.length !== part.length) tr = await Promise.all(part.map(s=>gtranslate([s]).then(x=>x.join(" "))));
    nt.push(...tr);
  }
  const uniq = [...new Set(sents.flatMap(s=>tokens(s)))];
  const gloss = {};
  for (let i = 0; i < uniq.length; i += 60){
    const batch = uniq.slice(i, i+60);
    try { const tr = await gtranslate(batch); if (tr.length === batch.length) batch.forEach((w,j)=>{ gloss[w.toLowerCase()] = tr[j]; }); } catch(e){}
  }
  const sentences = sents.map((tg,k)=>{
    const words = {};
    tokens(tg).forEach(w=>{ const g = gloss[w.toLowerCase()]; if (g) words[w] = g; });
    return {tg, nt: nt[k] || "", words};
  });
  return { pack: "📖 " + (title || sents[0].split(/\s+/).slice(0,4).join(" ") + "…"), story: true, source: "text", sentences, total };
}

function parsePack(raw){
  let t = raw.trim().replace(/^```(?:json)?/i,"").replace(/```$/,"").trim();
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a<0||b<0) throw new Error(I18N.t("words.lessons.vizhuJsonTekste"));
  const p = normPack(JSON.parse(t.slice(a,b+1)), {course: CURRENT_COURSE});   // Я2: lt/ru, tg/nt or <code> pairs
  if (!Array.isArray(p.sentences) || !p.sentences.length) throw new Error(I18N.t("words.lessons.urokeNetSentences"));
  p.sentences = p.sentences.filter(s=>s && s.tg && s.nt);
  if (!p.sentences.length) throw new Error(I18N.t("words.lessons.netPredlozheniyLtRu"));
  if (!p.pack) p.pack = I18N.t("words.lessons.urok3", {date: fmtDate(new Date())});
  return p;
}
