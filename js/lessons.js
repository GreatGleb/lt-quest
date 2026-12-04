// LT Quest — lessons: add / load / delete, plain text → story lesson, JSON parsing

// ---------- lessons ----------
function metaOf(L){ return {id:L.id, emoji:lessonEmoji(L), pack:L.pack, level:L.level, score:L.score, author:L.author, count:L.sentences.length, created:L.created||"", plays:0, story:!!L.story,
  access: L.private ? "private" : "public", ...(L.chapter ? {chapter: L.chapter} : {}), ...(L.chLevel ? {chLevel: L.chLevel} : {})}; }
// guest: only the guest's own lessons stay in this browser (🌐 published ones come from the server at every start)
const saveGuestLessons = () => store.set("ltq_packs", lessons.filter(l => !l.remote).slice(0, 100));
// A new lesson is 🔒 private (only its author sees it) unless raw.private === false (✅ «сразу опубликовать»).
// Level: the chapter's (chLevel) → the declared A1–C2 → automatic; the score is always automatic.
async function addLesson(raw){
  if (CLOUD){
    const r = await call("add-lesson", {pack: {...raw, private: raw.private !== false}});
    const L = r.lesson; lessonCache[L.id] = L;
    if (!lessons.some(x=>x.id===L.id)) lessons.unshift(metaOf(L));
    return {lesson:L, duplicate:r.duplicate};
  }
  const ex = lessons.find(x=>!x.remote && sentKey(x)===sentKey(raw));
  if (ex) return {lesson:ex, duplicate:true};
  const auto = assessLevel(raw.sentences), decl = String(raw.level||"").toUpperCase();
  const L = {...raw, id:"g"+Date.now().toString(36), author:"я", declaredLevel: raw.level||"", created:new Date().toISOString(), ...auto,
    level: raw.chLevel || (CEFR.includes(decl) ? decl : auto.level)};
  delete L.count; delete L.private;
  lessons.unshift(L); saveGuestLessons();
  return {lesson:L, duplicate:false};
}
async function loadLesson(meta){
  if (meta.sentences) return meta;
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
async function playLesson(meta, fresh, box){
  const att = attemptsFor(meta);
  if (!fresh && att.length === 1) return resumeAttempt(att[0].aid);
  if (!fresh && att.length > 1) return openAttempts(meta);
  try {
    // the warm-up (review.js) is picked while the lesson loads; it never fails the lesson
    const [L, warm] = await withLoader(box || $("#homeSave"), "открываю урок…", () => Promise.all([loadLesson(meta), pickWarmup(meta)]));
    if (!$("#play").classList.contains("hidden")) return;   // already playing something else meanwhile
    if (chapterOf(meta) && meta.level) L.level = meta.level;   // a chapter lesson has the chapter's level
    closeAttempts(); startGame(L, null, warm);
  }
  catch(e){ banner("⚠️ "+esc(e.message)); }
}
const isMine = l => AUTH ? String(l.author||"").toLowerCase() === AUTH.nick.toLowerCase() : (l.author === "я" && !l.remote);
// who may publish / hide / delete a lesson: its author or the admin (cloud); a guest — only the own local lessons (delete)
const canManage = l => CLOUD ? (isMine(l) || ADMIN) && !String(l.id||"").startsWith("g") && l.id !== "starter" : isMine(l);
async function deleteLesson(l){ return lessonsAccess([l], "delete", l.pack); }
// 🌐 publish / 🔒 hide / 🗑 delete lessons (one lesson or a whole chapter: `name` is what the question shows)
const ACCESS_ASK = {
  publish: (name, n) => `Опубликовать ${n > 1 ? `главу «${name}» (${n} ${plural(n,"урок","урока","уроков")})` : `урок «${name}»`}?\nЕго увидят и смогут играть все игроки, даже гости.`,
  hide: (name, n) => `Скрыть ${n > 1 ? `главу «${name}»` : `урок «${name}»`}?\nОн станет личным: у других игроков пропадёт из списка и перестанет открываться (их повторения фраз останутся).`,
  delete: (name, n) => `Удалить ${n > 1 ? `главу «${name}» (${n} ${plural(n,"урок","урока","уроков")})` : `урок «${name}»`}${CLOUD ? " из базы" : ""}?`
};
async function lessonsAccess(list, action, name){
  if (!confirm(ACCESS_ASK[action](name, list.length))) return false;
  try {
    if (CLOUD){
      const r = await withLoader($("#homeSave"), action === "delete" ? "удаляю…" : "меняю доступ…",
        () => call("lessons-access", {ids: list.map(l=>l.id), action}));
      const done = new Set(r.done || []);
      if (action === "delete") lessons = lessons.filter(x=>!done.has(x.id));
      else lessons.forEach(x => { if (done.has(x.id)) x.access = action === "hide" ? "private" : "public"; });
      done.forEach(id => delete lessonCache[id]);
      if ((r.errors||[]).length) banner("⚠️ " + esc(r.errors[0].error) + (r.errors.length > 1 ? ` (и ещё ${r.errors.length-1})` : ""));
    } else {
      const ids = new Set(list.map(l=>l.id));
      lessons = lessons.filter(x=>!ids.has(x.id));
      saveGuestLessons();
    }
    renderLessons();
    return true;
  } catch(e){ banner("⚠️ "+esc(e.message)); return false; }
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
  try { r = await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=lt&tl=ru&dt=t&q=" + encodeURIComponent(lines.join("\n"))); }
  catch(e){ throw new Error("нет связи с Google Translate"); }
  if (!r.ok) throw new Error("Google Translate не ответил (" + r.status + ")");
  const d = await r.json();
  return (d[0]||[]).map(x=>x[0]).join("").split("\n").map(s=>s.trim());
}
async function packFromText(text){
  const {title, sents, total} = splitStory(text);
  if (sents.length < 2) throw new Error("нужно хотя бы 2 предложения");
  // up to 80 sentences: translated 20 at a time (one GET request must stay short)
  let ru = [];
  for (let i = 0; i < sents.length; i += 20){
    const part = sents.slice(i, i+20);
    let tr = await gtranslate(part);
    if (tr.length !== part.length) tr = await Promise.all(part.map(s=>gtranslate([s]).then(x=>x.join(" "))));
    ru.push(...tr);
  }
  const uniq = [...new Set(sents.flatMap(s=>tokens(s)))];
  const gloss = {};
  for (let i = 0; i < uniq.length; i += 60){
    const batch = uniq.slice(i, i+60);
    try { const tr = await gtranslate(batch); if (tr.length === batch.length) batch.forEach((w,j)=>{ gloss[w.toLowerCase()] = tr[j]; }); } catch(e){}
  }
  const sentences = sents.map((lt,k)=>{
    const words = {};
    tokens(lt).forEach(w=>{ const g = gloss[w.toLowerCase()]; if (g) words[w] = g; });
    return {lt, ru: ru[k] || "", words};
  });
  return { pack: "📖 " + (title || sents[0].split(/\s+/).slice(0,4).join(" ") + "…"), story: true, source: "text", sentences, total };
}

function parsePack(raw){
  let t = raw.trim().replace(/^```(?:json)?/i,"").replace(/```$/,"").trim();
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a<0||b<0) throw new Error("Не вижу JSON в тексте");
  const p = JSON.parse(t.slice(a,b+1));
  if (!Array.isArray(p.sentences) || !p.sentences.length) throw new Error("В уроке нет sentences");
  p.sentences = p.sentences.filter(s=>s && s.lt && s.ru);
  if (!p.sentences.length) throw new Error("Нет предложений с lt и ru");
  if (!p.pack) p.pack = "Урок " + new Date().toLocaleDateString("ru");
  return p;
}
