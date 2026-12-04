// LT Quest — word focus in the lesson text: SRS keeps whole phrases, the player sees WORDS (step 4.7).
// A word of the text is marked by its EXACT form (case ignored, diacritics kept: kavą ≠ kavos ≠ kava):
//   "prob"  — ⚠️ this form was answered wrong in an exercise and not right since (progress.wstat, vocab.js wsProblem —
//             only the word an exercise really asked) → orange: «ошибка в этом слове»;
//   "due"   — 🔁 the form is in a phrase due today (next_review <= today) AND is not secure: not in another phrase with
//             interval ≥ 7 days that is not due (same "known form" as 🎧 listen) → teal: «пора повторить»;
//   "fresh" — not due and its phrase was answered today in a review / warm-up / problems run / lesson replay → pale
//             green: «освежено» — only in a sentence with no ⚠️ / 🔁 mark (otherwise it is just noise).
// At most FOCUS_MAX marked words per sentence: ⚠️ first (more mistakes first), then 🔁 (longer first).
// 🔁 and «освежено» only for meaningful words (no function words, ≥ 3 letters, see dueKey); ⚠️ for any asked word.
// Only on reading screens (story text, "🆕 Новое предложение") and in the phrases of «📖 Словарь», never in exercises —
// it would give answers away. Nothing is stored: worked out from SRS.deck + progress.wstat every time a text is drawn,
// so a right answer takes the mark off by itself. Reading changes neither SRS nor the marks (only 📖 meetings).
const FOCUS_MAX = 3, FOCUS_SECURE_DAYS = 7;

// frequent function words (lower case, no diacritics — compared with plain())
const DUE_STOP = new Set(("as tu jis ji mes jus jie jos ir o bet ar ne nei taip kad kas kur kada kodel kaip kiek cia ten " +
  "tai tas ta tie tos tuo sis si yra buvo bus esu esi esame esate man tau jam jai mums jums jiems mane tave ja jo ju " +
  "mano tavo musu jusu savo su be is ant prie per uz apie po pries iki nuo pas tarp labai dar jau tik net gal " +
  "taip pat viskas visi kitas kita labas aciu prasau").split(" "));

/** "Kavą" → "kavą" (lower case, punctuation off, diacritics kept). "" for a function word or a too short one. */
function dueKey(w){
  const k = norm(w), p = plain(w);
  return p.length < 3 || DUE_STOP.has(p) ? "" : k;
}
/** word focus of the deck now: due / fresh — form → lt of the phrase; secure — forms known in a phrase not due. */
function dueWords(){
  const today = SRS.dayKey(), due = new Map(), fresh = new Map(), secure = new Set();
  Object.values(SRS.deck).forEach(c => {
    const isDue = c.next_review <= today;
    if (!isDue && c.interval >= FOCUS_SECURE_DAYS) tokens(c.lt).forEach(w => secure.add(norm(w)));
    if (!isDue && !(c.last_review === today && c.review_count > 0)) return;   // a card new from a lesson is not "refreshed"
    const m = isDue ? due : fresh;
    tokens(c.lt).forEach(w => { const k = dueKey(w); if (k && !m.has(k)) m.set(k, c.lt); });
  });
  secure.forEach(k => due.delete(k));
  return {due, fresh, secure};
}
/** {cls, lt, err} for a form key (norm), without the per-sentence limit; null = no mark. */
function wordFocus(k, dw){
  if (!k || !dw || !/\p{L}/u.test(k)) return null;
  if (wsProblem(k)) return {cls: "prob", err: wsGet(k)[1]};
  if (!dueKey(k)) return null;
  if (dw.due.has(k)) return {cls: "due", lt: dw.due.get(k)};
  if (dw.fresh.has(k)) return {cls: "fresh", lt: dw.fresh.get(k)};
  return null;
}
/** form key → mark for ONE sentence: ≤ FOCUS_MAX words (⚠️ first, then 🔁); «освежено» only when nothing else is marked. */
function focusMarks(lt, dw){
  const out = new Map();
  if (!dw) return out;
  const all = [...new Set(tokens(String(lt || "")).map(norm))].map(k => ({k, m: wordFocus(k, dw)})).filter(x => x.m);
  const rank = x => x.m.cls === "prob" ? 1000 + x.m.err : x.k.length;
  let pick = all.filter(x => x.m.cls !== "fresh");
  if (!pick.length) pick = all;
  pick.sort((a, b) => rank(b) - rank(a)).slice(0, FOCUS_MAX).forEach(x => out.set(x.k, x.m));
  return out;
}
/** {cls, lt} for a word of the text, or null. marks: focusMarks() of its sentence. */
function wordMark(s, w, marks){ return marks ? marks.get(norm(w)) || null : null; }
// the gloss line under the text
function dueGloss(el){
  if (el.classList.contains("prob")) return ` · ⚠️ ошибка в этом слове${+el.dataset.err > 1 ? ` (${el.dataset.err} раза)` : ""}`;
  if (el.classList.contains("due")) return ` · 🔁 на повторе: «${el.dataset.due}»`;
  if (el.classList.contains("fresh")) return " · ✓ освежено сегодня";
  return "";
}
// the legend above the text, only when something is marked: «⚠️ 1 с ошибкой» · «● 2 слова пора повторить» · «✓ 1 освежено сегодня»
const wordsWord = n => n%10===1&&n%100!==11 ? "слово" : [2,3,4].includes(n%10)&&![12,13,14].includes(n%100) ? "слова" : "слов";
function fillDueLegend(){
  const box = $("#dueLegend"); if (!box) return;
  const count = cls => new Set([...document.querySelectorAll(`#stage .w.${cls}`)].map(e => norm(e.dataset.w))).size;
  const p = count("prob"), n = count("due"), f = count("fresh");
  box.innerHTML = (p ? `<span class="dl-prob">⚠️ <span><b>${p}</b> с ошибкой</span></span>` : "") + (n ? `<span class="dl-due"><i class="dl-dot"></i><span><b>${n} ${wordsWord(n)}</b> пора повторить</span></span>` : "") +
                  (f ? `<span class="dl-fresh">✓ ${f} освежено сегодня</span>` : "");
  box.classList.toggle("hidden", !p && !n && !f);
  if (n) showDueTip();
}
// once per device: a bubble under the first teal word explains it. Closed by «Понятно» or by tapping any word.
const DUE_TIP_KEY = "ltq_tip_due";
function showDueTip(){
  if (store.get(DUE_TIP_KEY, false) || $("#dueTip")) return;
  const w = document.querySelector("#stage .w.due"), card = $("#stage").closest(".stage-card");
  if (!w || !card) return;
  const tip = document.createElement("div");
  tip.id = "dueTip"; tip.className = "due-tip";
  tip.innerHTML = `<b>🔁 Пора повторить</b><span>Бирюзовым — слова, которые пора освежить, оранжевой волной — слова с недавней ошибкой. Нажми на слово — услышишь его.</span>
    <button class="btn small" id="dueTipOk">Понятно</button>`;
  $("#stage").appendChild(tip);                       // inside #stage: gone with the step; positioned in .stage-card
  const cr = card.getBoundingClientRect(), wr = w.getBoundingClientRect(), tw = tip.offsetWidth;
  const center = wr.left - cr.left + wr.width / 2;
  const left = Math.max(8, Math.min(center - tw / 2, cr.width - tw - 8));
  tip.style.top = (wr.bottom - cr.top + 12) + "px";
  tip.style.left = left + "px";
  tip.style.setProperty("--ax", Math.max(14, Math.min(center - left - 6, tw - 26)) + "px");
  const close = () => { store.set(DUE_TIP_KEY, true); tip.remove(); };
  $("#dueTipOk").onclick = close;
  document.querySelectorAll("#stage .w").forEach(x => x.addEventListener("click", close, {once: true}));
}
