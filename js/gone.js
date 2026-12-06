// LT Quest — a lesson that is gone (task 9): tap its grey line (📖 dictionary, «✅ Пройдено ранее») → a card: the title,
// the author, why it can't be opened — «🗑 автор удалил урок» / «🔒 автор скрыл урок — сделал личным, может вернуть»
// (or «ты удалил / скрыл» for my own) — and what is still mine: its phrases in my repetition (SRS cards), my best
// result, an unfinished attempt that can still be played to the end. Unknown reason (an old record without the lesson
// id, the server says nothing) → «урок недоступен» honestly.
let goneFrom = null;
function openGone(ids, title){
  goneFrom = document.activeElement;
  ids = (ids || []).filter(Boolean);
  const infos = ids.map(archivedInfo).filter(Boolean), a = infos.find(x => x.author) || infos[0] || null, mine = archMine(a);
  // a chapter whose lessons went different ways: some deleted, some hidden
  const kinds = [...new Set(infos.map(x => x.why))], why = kinds.length > 1 ? "mixed" : a ? a.why : "";
  const name = title || (a && a.title) || "урок";
  const cards = Object.values(SRS.deck || {}).filter(c => ids.includes(c.lesson_id));
  const ses = (progress.sessions || []).filter(s => ids.includes(s.lessonId));
  const best = ses.length ? Math.max(...ses.map(s => s.pct || 0)) : null;
  const att = AT.attempts.filter(x => ids.includes(x.key));
  const many = ids.length > 1;
  const reason = !why ? "Открыть нельзя: урок недоступен — игра не знает, что с ним случилось."
    : why === "mixed" ? "Открыть нельзя: часть уроков главы 🗑 удалена, часть 🔒 скрыта автором."
    : many ? (why === "deleted" ? `Открыть нельзя: 🗑 ${mine ? "ты удалил" : "автор удалил"} эти уроки главы.` : `Открыть нельзя: 🔒 ${mine ? "ты скрыл" : "автор скрыл"} эти уроки главы — ${mine ? "вернуть: 🌐 в списке уроков" : "он может вернуть их"}.`)
    : why === "deleted" && a && a.by === "owner" ? "Открыть нельзя: 🗑 урок удалил владелец главы, которую он продолжал."
    : why === "deleted" && a && a.by === "admin" ? "Открыть нельзя: 🗑 урок удалил админ."
    : why === "deleted" ? (mine ? "Открыть нельзя: 🗑 ты удалил этот урок." : "Открыть нельзя: 🗑 автор удалил урок.")
    : (mine ? "🔒 Ты скрыл этот урок — сделал личным. Вернуть: найди его в списке уроков и нажми 🌐." : "Открыть нельзя: 🔒 автор скрыл урок — сделал личным. Он может вернуть его — тогда урок снова появится.");
  const left = [];
  if (cards.length) left.push(`🔁 Фраз этого урока в твоём повторении: <b>${cards.length}</b> — они остаются и повторяются как обычно.`);
  const doneIds = new Set(ses.map(s => s.lessonId));
  if (best != null) left.push(many ? `✓ Пройдено ${doneIds.size} из ${ids.length} ${plural(ids.length, "урока", "уроков", "уроков")}, лучший результат: <b>${best}%</b>.`
    : `✓ Твой лучший результат: <b>${best}%</b>${ses.length > 1 ? ` (сыграно ${ses.length} ${plural(ses.length, "раз", "раза", "раз")})` : ""}.`);
  if (att.length) left.push(`▶ Начатая попытка — её можно доиграть: «⏸ Начатые уроки» на главной.`);
  if (!left.length) left.push("Своих фраз из этого урока в повторении нет.");
  $("#goneTitle").textContent = /^\p{Extended_Pictographic}/u.test(name) ? name : "📚 " + name;   // one icon
  $("#goneBody").innerHTML = `${a && a.author && !mine ? `<p class="muted">Автор: <b>${esc(a.author)}</b></p>` : ""}
    <p class="gone-why why-${why || "unknown"}">${reason}</p><div class="task" style="margin:14px 0 6px">Что осталось у тебя</div>
    <ul class="gone-left">${left.map(x => `<li>${x}</li>`).join("")}</ul>`;
  $("#goneSheet").classList.remove("hidden");
  setTimeout(() => $("#goneClose").focus(), 50);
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
