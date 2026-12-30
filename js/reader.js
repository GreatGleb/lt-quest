// LT Quest — «📖 Читать всю главу»: the whole text of a chapter (≈ 1 page of a book, all its lessons in order) in one
// sheet, the same view as the 📖 read step of a lesson (storyHTML / wireStory, js/exercises.js): 🔊 per phrase,
// «▶ Слушать всю главу», words with their translation on a tap, RU per phrase / «Показать весь перевод».
// Only reading: no exercises, no attempt, no XP, no SRS, the lesson locks don't apply (later lessons can be read too).
// Opening it counts the words as read (📖 «Прочитано всего», js/vocab.js wordsRead) — like a story read step.
// Lessons come from loadLesson (cloud: one request per lesson not cached yet, in parallel).
let readerFrom = null;                     // «📖 Читать всю главу» it was opened with — the focus goes back there
let readerCur = null;                      // [g, box] of the open reader (a language switch draws it again)
async function openChapterReader(g, box, again){
  if (!again) readerFrom = document.activeElement;
  readerCur = [g, box];
  const keep = again ? [$("#readerSheet .sheet-card").scrollTop, $("#readerBody").scrollTop] : [0, 0];   // with a video the text scrolls under it
  try {
    const packs = await withLoader(box, t("words.reader.otkryvayuGlavu"), () => Promise.all(g.lessons.map(loadLesson)));
    if (document.body.dataset.screen !== "home") return;      // it loaded slowly and a lesson was started meanwhile
    const parts = packs.map(p => p.sentences || []), sents = parts.flat();
    if (!sents.length) throw new Error(t("words.reader.glaveNetTeksta"));
    const body = $("#readerBody");
    $("#readerTitle").innerHTML = (sents.some(s => s.yt) ? YT_ICON : "📖") + " " + esc(g.title);
    body.innerHTML = t("words.reader.tolkoChtenieBezZadaniy", {count: tn("words.reader.fraz", sents.length), count2: tn("words.reader.urokov", parts.length), storyHTML: storyHTML(sents, dueWords()), some: packs.some(p => p.source === "text") ? t("words.reader.perevodMashinnyyGoogle") : ""});
    // where each lesson starts: a thin «Урок k» line (only between lessons, not before the first)
    let at = 0;
    parts.forEach((p, k) => {
      if (k > 0 && p.length){
        const el = body.querySelector(`.sent[data-k="${at}"]`);
        if (el) el.insertAdjacentHTML("beforebegin", t("words.reader.urok", {k: k + 1}));
      }
      at += p.length;
    });
    sents.forEach((s, k) => {                                     // 😂 a chapter of memes: each picture over its phrases (js/meme.js)
      if (memeSrc(s) && (!k || sents[k - 1].meme !== s.meme)) body.querySelector(`.sent[data-k="${k}"]`).insertAdjacentHTML("beforebegin", `<img class="rd-meme" src="${memeSrc(s)}" alt="">`);
    });
    $("#readerSheet").classList.remove("hidden");
    if (typeof vidReader === "function") vidReader(sents);        // 🎬 a chapter with a video (js/video.js)
    wireStory(body, sents);
    $("#readerSheet .sheet-card").scrollTop = keep[0]; body.scrollTop = keep[1];
    applySoundUI();
    if (!again) wordsRead(sents.map(s => s.tg));
  } catch(e){ toast("⚠️ " + esc(e.message)); }
}
function closeReader(){
  if ($("#readerSheet").classList.contains("hidden")) return;
  stopStory(); stopSound(); storyCtx = null; readerCur = null;
  if (typeof vidReader === "function") vidReader(null);
  $("#readerSheet").classList.add("hidden");
  $("#readerBody").innerHTML = "";        // no second copy of [data-say] / .sent on the page
  // ✕ / Esc / the backdrop: back to its «📖 Читать всю главу» (the list may have been redrawn — the same chapter's button)
  const ch = readerFrom && readerFrom.dataset && readerFrom.dataset.chread;
  focusBack(readerFrom && !readerFrom.isConnected && ch != null ? document.querySelector(`[data-chread="${ch}"]`) : readerFrom);
  readerFrom = null;
}
$("#readerClose").onclick = closeReader;
$("#readerSheet").onclick = e => { if (e.target.id === "readerSheet") closeReader(); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#readerSheet").classList.contains("hidden")) closeReader(); });
// the interface language changed: the open reader is drawn again (the place stays; the voice stops; the words are not counted twice)
onUiLang(() => { if (readerCur && !$("#readerSheet").classList.contains("hidden")){ stopStory(); stopSound(); openChapterReader(readerCur[0], readerCur[1], true); } });
