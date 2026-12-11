// LT Quest — «📖 Читать всю главу»: the whole text of a chapter (≈ 1 page of a book, all its lessons in order) in one
// sheet, the same view as the 📖 read step of a lesson (storyHTML / wireStory, js/exercises.js): 🔊 per phrase,
// «▶ Слушать всю главу», words with their translation on a tap, RU per phrase / «Показать весь перевод».
// Only reading: no exercises, no attempt, no XP, no SRS, the lesson locks don't apply (later lessons can be read too).
// Opening it counts the words as read (📖 «Прочитано всего», js/vocab.js wordsRead) — like a story read step.
// Lessons come from loadLesson (cloud: one request per lesson not cached yet, in parallel).
let readerFrom = null;                     // «📖 Читать всю главу» it was opened with — the focus goes back there
async function openChapterReader(g, box){
  readerFrom = document.activeElement;
  try {
    const packs = await withLoader(box, "открываю главу…", () => Promise.all(g.lessons.map(loadLesson)));
    const parts = packs.map(p => p.sentences || []), sents = parts.flat();
    if (!sents.length) throw new Error("В главе нет текста");
    const body = $("#readerBody");
    $("#readerTitle").textContent = "📖 " + g.title;
    body.innerHTML = `
      <div class="muted rd-sub">${sents.length} ${plural(sents.length, "фраза", "фразы", "фраз")} · ${parts.length} ${plural(parts.length, "урок", "урока", "уроков")} · только чтение — без заданий и XP</div>
      <div class="row" style="margin:8px 0 12px">
        <button class="btn sndbtn" data-story-play>▶ Слушать всю главу</button>
        <button class="btn ghost small" data-story-ru>Показать весь перевод</button>
        <button class="btn ghost small rs-btn" data-readset aria-haspopup="dialog" aria-expanded="false" aria-label="Настройки чтения" title="Размер текста и интервал">Aa</button>
      </div>
      ${storyHTML(sents, dueWords())}
      ${packs.some(p => p.source === "text") ? `<div class="note">🤖 Перевод машинный (Google Translate) — может быть неточным.</div>` : ""}
      <div class="gloss sticky" aria-live="polite">Нажми на слово — увидишь перевод</div>`;
    // where each lesson starts: a thin «Урок k» line (only between lessons, not before the first)
    let at = 0;
    parts.forEach((p, k) => {
      if (k > 0 && p.length){
        const el = body.querySelector(`.sent[data-k="${at}"]`);
        if (el) el.insertAdjacentHTML("beforebegin", `<div class="rd-part">Урок ${k + 1}</div>`);
      }
      at += p.length;
    });
    wireStory(body, sents);
    $("#readerSheet").classList.remove("hidden");
    $("#readerSheet .sheet-card").scrollTop = 0;
    applySoundUI();
    wordsRead(sents.map(s => s.lt));
  } catch(e){ toast("⚠️ " + esc(e.message)); }
}
function closeReader(){
  if ($("#readerSheet").classList.contains("hidden")) return;
  stopStory(); stopSound(); storyCtx = null;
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
