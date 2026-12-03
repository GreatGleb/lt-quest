// LT Quest — due words in the lesson text: SRS keeps whole phrases, the player sees WORDS.
// A word of the text is marked only when this EXACT form (case ignored, diacritics kept: kavą ≠ kavos ≠ kava)
// is in a phrase that is:
//   "due"   — due today (next_review <= today) → teal: «пора повторить»;
//   "fresh" — not due and answered today in a review / warm-up / problems run / lesson replay → pale green: «освежено».
// The form is what is repeated (the review shows the same phrase), so other forms of the word are not marked.
// Only meaningful words: no function words, nothing shorter than 3 letters. Only on reading screens (story text,
// "🆕 Новое предложение"), never in exercises — it would give answers away. Nothing is stored: it is worked out
// from SRS.deck every time a text is drawn, so answering a phrase takes its mark off by itself.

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
/** word form → lt of the phrase, for the phrases due today and the ones refreshed today. */
function dueWords(){
  const today = SRS.dayKey(), due = new Map(), fresh = new Map();
  Object.values(SRS.deck).forEach(c => {
    const isDue = c.next_review <= today;
    if (!isDue && !(c.last_review === today && c.review_count > 0)) return;   // a card new from a lesson is not "refreshed"
    const m = isDue ? due : fresh;
    tokens(c.lt).forEach(w => { const k = dueKey(w); if (k && !m.has(k)) m.set(k, c.lt); });
  });
  return {due, fresh};
}
/** {cls, lt} for a word of the text, or null. */
function wordMark(s, w, dw){
  if (!dw) return null;
  const k = dueKey(w);
  if (!k) return null;
  if (dw.due.has(k)) return {cls: "due", lt: dw.due.get(k)};
  if (dw.fresh.has(k)) return {cls: "fresh", lt: dw.fresh.get(k)};
  return null;
}
// " · 🔁 на повторе: «…»" / " · ✓ освежено сегодня" for the gloss line under the text
function dueGloss(el){
  if (el.classList.contains("due")) return ` · 🔁 на повторе: «${el.dataset.due}»`;
  if (el.classList.contains("fresh")) return " · ✓ освежено сегодня";
  return "";
}
// the legend above the text, only when something is marked: «🔁 Бирюзовым — пора повторить (N) · ✓ Зелёным — освежено (M)»
function fillDueLegend(){
  const box = $("#dueLegend"); if (!box) return;
  const count = cls => new Set([...document.querySelectorAll(`#stage .w.${cls}`)].map(e => dueKey(e.dataset.w))).size;
  const n = count("due"), f = count("fresh");
  box.innerHTML = [n ? `<span class="k-due">🔁 Бирюзовым</span> — слова, которые пора повторить (${n})` : "",
                   f ? `<span class="k-fresh">✓ Зелёным</span> — освежено сегодня (${f})` : ""].filter(Boolean).join(" · ");
  box.classList.toggle("hidden", !n && !f);
}
