// LT Quest — a lesson that is gone (task 9): tap its grey line (📖 dictionary, «✅ Пройдено ранее») → a card: the title,
// the author, why it can't be opened — «🗑 автор удалил урок» / «🔒 автор скрыл урок — сделал личным, может вернуть»
// (or «ты удалил / скрыл» for my own) — and what is still mine: its phrases in my repetition (SRS cards), my best
// result, an unfinished attempt that can still be played to the end. Unknown reason (an old record without the lesson
// id, the server says nothing) → «урок недоступен» honestly.
let goneFrom = null;
let goneCur = null;                        // [ids, title] of the open card (a language switch draws it again)
function openGone(ids, title, again){
  if (!again) goneFrom = document.activeElement;
  goneCur = [ids, title];
  ids = (ids || []).filter(Boolean);
  const infos = ids.map(archivedInfo).filter(Boolean), a = infos.find(x => x.author) || infos[0] || null, mine = archMine(a);
  // a chapter whose lessons went different ways: some deleted, some hidden
  const kinds = [...new Set(infos.map(x => x.why))], why = kinds.length > 1 ? "mixed" : a ? a.why : "";
  const name = title || (a && a.title) || t("words.gone.urok");
  const cards = Object.values(SRS.deck || {}).filter(c => ids.includes(c.lesson_id));
  const ses = (progress.sessions || []).filter(s => ids.includes(s.lessonId));
  const best = ses.length ? Math.max(...ses.map(s => s.pct || 0)) : null;
  const att = AT.attempts.filter(x => ids.includes(x.key));
  const many = ids.length > 1;
  const reason = !why ? t("words.gone.otkrytNelzyaUrokNedostupen")
    : why === "mixed" ? t("words.gone.otkrytNelzyaChastUrokov")
    : many ? (why === "deleted" ? t("words.gone.otkrytNelzyaEtiUroki", {mine: mine ? t("words.gone.tyUdalil") : t("words.gone.avtorUdalil")}) : t("words.gone.otkrytNelzyaEtiUroki2", {mine: mine ? t("words.gone.tySkryl") : t("words.gone.avtorSkryl"), mine2: mine ? t("words.gone.vernutSpiskeUrokov") : t("words.gone.onMozhetVernutIh")}))
    : why === "deleted" && a && a.by === "owner" ? t("words.gone.otkrytNelzyaUrokUdalil")
    : why === "deleted" && a && a.by === "admin" ? t("words.gone.otkrytNelzyaUrokUdalil2")
    : why === "deleted" ? (mine ? t("words.gone.otkrytNelzyaTyUdalil") : t("words.gone.otkrytNelzyaAvtorUdalil"))
    : (mine ? t("words.gone.tySkrylEtotUrok") : t("words.gone.otkrytNelzyaAvtorSkryl"));
  const left = [];
  if (cards.length) left.push(t("words.gone.frazEtogoUrokaTvoem", {length: cards.length}));
  const doneIds = new Set(ses.map(s => s.lessonId));
  if (best != null) left.push(many ? t("words.gone.proydenoLuchshiyRezultat", {size: doneIds.size, count: tn("words.gone.urokov", ids.length), best})
    : t("words.gone.tvoyLuchshiyRezultat", {best, length: ses.length > 1 ? t("words.gone.sygrano", {count: tn("words.gone.raz", ses.length)}) : ""}));
  if (att.length) left.push(t("words.gone.nachatayaPopytkaEeMozhno"));
  if (!left.length) left.push(t("words.gone.svoihFrazEtogoUroka"));
  $("#goneTitle").textContent = /^\p{Extended_Pictographic}/u.test(name) ? name : "📚 " + name;   // one icon
  $("#goneBody").innerHTML = t("words.gone.chtoOstalosTebya", {a: a && a.author && !mine ? t("words.gone.avtor", {author: esc(a.author)}) : "", why: why || "unknown", reason, join: left.map(x => `<li>${x}</li>`).join("")});
  $("#goneSheet").classList.remove("hidden");
  if (!again) setTimeout(() => $("#goneClose").focus(), 50);
}
function closeGone(){
  if ($("#goneSheet").classList.contains("hidden")) return;
  $("#goneSheet").classList.add("hidden");
  if (goneFrom && goneFrom.isConnected && goneFrom !== document.body) goneFrom.focus();
}
$("#goneClose").onclick = closeGone;
$("#goneOk").onclick = closeGone;
$("#goneSheet").onclick = e => { if (e.target.id === "goneSheet") closeGone(); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#goneSheet").classList.contains("hidden")) closeGone(); });

onUiLang(() => { if (goneCur && !$("#goneSheet").classList.contains("hidden")) openGone(goneCur[0], goneCur[1], true); });
