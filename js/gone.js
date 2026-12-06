// LT Quest — a lesson that is gone (task 9): tap its grey line (📖 dictionary, «✅ Пройдено ранее») → a card: the title,
// the author, why it can't be opened — «🗑 автор удалил урок» / «🔒 автор скрыл урок — сделал личным, может вернуть»
// (or «ты удалил / скрыл» for my own) — and what is still mine: its phrases in my repetition (SRS cards), my best
// result, an unfinished attempt that can still be played to the end. Unknown reason (an old record without the lesson
// id, the server says nothing) → «урок недоступен» honestly.
function openGone(ids, title){
  ids = (ids || []).filter(Boolean);
  const a = ids.map(archivedInfo).find(Boolean) || null, mine = archMine(a), why = a ? a.why : "";
  const name = title || (a && a.title) || "урок";
  const cards = Object.values(SRS.deck || {}).filter(c => ids.includes(c.lesson_id));
  const ses = (progress.sessions || []).filter(s => ids.includes(s.lessonId));
  const best = ses.length ? Math.max(...ses.map(s => s.pct || 0)) : null;
  const att = AT.attempts.filter(x => ids.includes(x.key));
  const reason = !why ? "Открыть нельзя: урок недоступен — игра не знает, что с ним случилось."
    : why === "deleted" ? (mine ? "Открыть нельзя: 🗑 ты удалил этот урок." : "Открыть нельзя: 🗑 автор удалил урок.")
    : (mine ? "🔒 Ты скрыл этот урок — сделал личным. Вернуть: найди его в списке уроков и нажми 🌐." : "Открыть нельзя: 🔒 автор скрыл урок — сделал личным. Он может вернуть его — тогда урок снова появится.");
  const left = [];
  if (cards.length) left.push(`🔁 Фраз этого урока в твоём повторении: <b>${cards.length}</b> — они остаются и повторяются как обычно.`);
  if (best != null) left.push(`✓ Твой лучший результат: <b>${best}%</b>${ses.length > 1 ? ` (сыграно ${ses.length} ${plural(ses.length, "раз", "раза", "раз")})` : ""}.`);
  if (att.length) left.push(`▶ Начатая попытка — её можно доиграть: «⏸ Начатые уроки» на главной.`);
  if (!left.length) left.push("Своих фраз из этого урока в повторении нет.");
  $("#goneTitle").textContent = "📚 " + name;
  $("#goneBody").innerHTML = `${a && a.author && !mine ? `<p class="muted">Автор: <b>${esc(a.author)}</b></p>` : ""}
    <p class="gone-why why-${why || "unknown"}">${reason}</p><div class="task" style="margin:14px 0 6px">Что осталось у тебя</div>
    <ul class="gone-left">${left.map(x => `<li>${x}</li>`).join("")}</ul>`;
  $("#goneSheet").classList.remove("hidden");
  setTimeout(() => $("#goneClose").focus(), 50);
}
function closeGone(){ $("#goneSheet").classList.add("hidden"); }
$("#goneClose").onclick = closeGone;
$("#goneOk").onclick = closeGone;
$("#goneSheet").onclick = e => { if (e.target.id === "goneSheet") closeGone(); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#goneSheet").classList.contains("hidden")) closeGone(); });
