// LT Quest — lessons: add / load / delete, plain text → story lesson, JSON parsing

// ---------- lessons ----------
function metaOf(L){ return {id:L.id, emoji:lessonEmoji(L), pack:L.pack, level:L.level, score:L.score, author:L.author, count:L.sentences.length, created:L.created||"", plays:0, story:!!L.story}; }
async function addLesson(raw){
  if (CLOUD){
    const r = await call("add-lesson", {pack: raw});
    const L = r.lesson; lessonCache[L.id] = L;
    if (!lessons.some(x=>x.id===L.id)) lessons.unshift(metaOf(L));
    return {lesson:L, duplicate:r.duplicate};
  }
  const ex = lessons.find(x=>sentKey(x)===sentKey(raw));
  if (ex) return {lesson:ex, duplicate:true};
  const L = {...raw, id:"g"+Date.now().toString(36), author:"я", declaredLevel: raw.level||"", created:new Date().toISOString(), ...assessLevel(raw.sentences)};
  delete L.count;
  lessons.unshift(L); store.set("ltq_packs", lessons.slice(0,100));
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
const isMine = l => AUTH ? String(l.author||"").toLowerCase() === AUTH.nick.toLowerCase() : l.author === "я";
async function deleteLesson(l){
  if (!confirm(`Удалить урок «${l.pack}»${CLOUD?" из общей базы":""}?`)) return;
  try {
    if (CLOUD) await call("delete-lesson", {id:l.id});
    lessons = lessons.filter(x=>x.id!==l.id);
    if (!CLOUD) store.set("ltq_packs", lessons);
    renderLessons();
  } catch(e){ banner("⚠️ "+esc(e.message)); }
}
// ---- plain Lithuanian text → story lesson (machine translation via Google) ----
const looksLikeJson = raw => /^\s*(```|\{|\[)/.test(raw) || raw.includes('"sentences"');
function splitStory(text){
  const lines = text.replace(/\r/g,"").split("\n").map(x=>x.trim()).filter(Boolean);
  let title = "";
  if (lines.length > 1 && lines[0].length <= 60 && !/[.!?…]["»”)]*$/.test(lines[0])) title = lines.shift();
  const body = lines.join(" ");
  const parts = body.match(/[^.!?…]+[.!?…]+["»”)]*|[^.!?…]+$/g) || [];
  return { title, sents: parts.map(s=>s.trim()).filter(s=>/\p{L}/u.test(s)).slice(0, CH_MAX_SENTS) };   // a long text becomes a chapter (chapters.js)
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
  const {title, sents} = splitStory(text);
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
  return { pack: "📖 " + (title || sents[0].split(/\s+/).slice(0,4).join(" ") + "…"), story: true, source: "text", sentences };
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
