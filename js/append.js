// LT Quest — «➕ Добавить в главу» (task 8): a new lesson at the end of an existing chapter (any chapter for now).
// • My own chapter (answer 8а): the server appends it — k = n+1…, the old lessons get n+1 (names «… · Урок k/N»,
//   columns «Глава», «Урок k/n»; gas/Code.gs appendLessons_). A guest: the same, in this browser.
// • Someone else's chapter (✓ LT Quest too): their lessons can't change → my lesson is a continuation that points to the
//   chapter (chapter.base = its key «c|author|title|n», js/chapters.js lessonGroups puts it at the end; it opens after
//   the chapter's last lesson). Private by default; publishing is allowed with a warning — the chapter's owner may remove
//   it from their chapter (🗑 «Убрать из моей главы», the server lets the owner delete continuations of their chapter).
//   If the owner deletes / hides the chapter, the continuation stays with its author as a chapter of its own.
// Target: a chapter (n ≥ 2), or my own single lesson: it becomes «… · Урок 1/N» of a new chapter (its name = the chapter's
// title; key «s|<id>»; the server: append-lessons with ONE id of a lesson without a chapter). Someone else's single lesson
// can't be continued. Picked in «➕ Новый» (#appendTo) or by the prompt mode «➕ Продолжить главу» (js/prompt.js),
// which presets #appendTo.
const chKeyOwner = key => String(key || "").split("|")[1] || "";
// the chapters I can add to: every chapter in my list (title · k/n · author)
// (a chapter from before 4.3 — only «· Урок k/n» in the name, no chapter field — can't be renumbered: left out)
// + my own single lessons (a group without a chapter): continued, they become a chapter
const ownLesson = l => isMine(l) && !isSiteLesson(l) && (CLOUD ? /^L/.test(String(l.id || "")) : !l.remote);
function appendTargets(){
  return lessonGroups(allLessons()).filter(g => g.chapter ? g.lessons.length >= 2 && chOwn(g).every(l => l.chapter)
      : g.lessons.length === 1 && g.lessons[0].id && ownLesson(g.lessons[0]))
    .map(g => g.chapter ? g : {...g, key: "s|" + g.lessons[0].id, single: true});   // a stable key (the group's has a list index)
}
// the chapter's own lessons (without the continuations of other players)
const chOwn = g => g.lessons.filter(l => !(l.chapter && l.chapter.base));
const ownChapter = g => g.single || (chOwn(g).length >= 2 && chOwn(g).every(ownLesson));
function renderAppendTo(){
  const sel = $("#appendTo"); if (!sel) return;
  const cur = sel.value, ts = appendTargets();
  $("#appendRow").classList.toggle("hidden", !ts.length);
  sel.innerHTML = t("words.append.novyyUrokNovayaGlava", {join: ts.map(g =>
    `<option value="${esc(g.key)}">${g.single ? t("words.append.prodolzhitUrok", {title: esc(g.title)}) : t("words.append.glavu", {title: esc(g.title), count: tn("words.append.urokov", g.lessons.length), ownChapter: ownChapter(g) ? "" : " · " + esc(g.lessons[0].author || "")})}</option>`).join("")});
  if (ts.some(g => g.key === cur)) sel.value = cur;
}
// the import went to a chapter: packs (from chapterLessons of ONE chapter spec) → appended; returns the added results
async function appendToChapter(key, chs, err){
  const g = appendTargets().find(x => x.key === key);
  if (!g) throw new Error(t("words.append.glavaNaydenaVyberiEe"));
  if (chs.length !== 1) throw new Error(t("words.append.glavuMozhnoDobavitOdnu"));
  const own = ownChapter(g), sents = chs[0].sentences, parts = splitParts(sents.slice(0, CH_MAX_SENTS)), m = parts.length;
  const n = own ? chOwn(g).length : g.lessons.length;     // own: its own lessons are renumbered; a continuation: after all
  const pub = CLOUD && $("#publishNow").checked;
  const mk = (p, j, N, extra) => ({pack: chapterName(g.title, n + j + 1, N), level: g.level || "", chLevel: g.level || "", story: true,
    chapter: {title: chapterTitle(g.title, N), k: n + j + 1, n: N, ...extra}, sentences: p, private: !pub});
  if (own){
    const N = n + m;
    if (!CLOUD){                                   // a guest: everything in this browser
      chOwn(g).forEach(l => { l.chapter = {title: chapterTitle(g.title, N), k: l._k, n: N}; l.pack = chapterName(g.title, l._k, N);
        if (g.single && g.level) l.chLevel = g.level; });     // a single lesson → «Урок 1/N», the chapter's level = its level
      const out = [];
      for (let j = 0; j < m; j++) out.push(await addLesson(mk(parts[j], j, N)));
      saveGuestLessons(); return out;
    }
    let r;
    try { r = await withLoader(err, m > 1 ? t("words.append.dobavlyayuGlavu", {count: tn("words.append.urokov", m)}) : t("words.append.dobavlyayuUrokGlavu"),
      () => call("append-lessons", {ids: chOwn(g).map(l => l.id), packs: parts.map((p, j) => mk(p, j, N))})); }
    // i18n-ignore: matches the Russian text of the (old) server answer
  catch(e){ if (e.code === "chapter_lessons_needed" || /unknown path|нужны уроки главы/.test(e.message || "")) throw new Error(t("words.append.serverIgryEscheObnovlen")); throw e; }
    (r.renamed || []).forEach(x => { const l = lessons.find(y => y.id === x.id); if (l){ l.pack = x.pack; l.chapter = x.chapter; } if (lessonCache[x.id]) Object.assign(lessonCache[x.id], {pack: x.pack, chapter: x.chapter}); });
    return (r.lessons || []).map(L => { lessonCache[L.id] = L; if (!lessons.some(x => x.id === L.id)) lessons.unshift({...metaOf(L), ...(uiNtLang() !== "ru" ? {ntLang: uiNtLang()} : {})}); return {lesson: L, duplicate: false}; });
  }
  // someone else's chapter: continuations pointing to it
  if (pub && !confirm(t("words.append.opublikovatProdolzhenieChuzhoy", {title: g.title}))) $("#publishNow").checked = false;
  const pub2 = CLOUD && $("#publishNow").checked, N = n + m;
  // its own name (not «· Урок k/N» of the chapter: the owner may append a lesson with that very name later)
  const who = AUTH ? AUTH.nick : t("words.append.guestWho");
  const res = await addLessons(parts.map((p, j) => ({...mk(p, j, N, {base: g.key}), private: !pub2,
    pack: fitText(t("words.append.prodolzhenie", {title: g.title, who, m: m > 1 ? " " + (j + 1) : ""}), CH_NAME_MAX)})), err);
  // an older server drops chapter.base → the lesson is a chapter of its own; say so
  if (CLOUD && res.some(x => !(x.lesson.chapter && x.lesson.chapter.base))) res.oldServer = true;
  return res;
}
const isContinuation = l => !!(l.chapter && l.chapter.base);
// the owner of the chapter a continuation points to (not its author): may remove it from the chapter
// (the owner may DELETE it — it is gone for its author too: the menu says so)
const canRemoveCont = l => isContinuation(l) && CLOUD && AUTH && chKeyOwner(l.chapter.base) === AUTH.nick.toLowerCase() && !isMine(l);
