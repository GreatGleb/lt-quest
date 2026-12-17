// LT Quest — «📋 Промпт для ChatGPT» (4.4): a one-screen sheet that builds a prompt for a NEW STORY.
// Chips: style · level (Авто = the higher of the vocabulary goal level and the level of the last lesson done ≥ 80%,
// at most B2) · size (lesson ~10 / chapter 25–40). «О чём история?» — optional topic. Two checkboxes:
//   «Вплести мои проблемные слова» — up to 8 words / short phrases from SRS.deck (read only): problem phrases first
//     (isProblem, js/review.js: mistakes and the last answer not clean; most mistakes first), then the ones due today.
//     A phrase of ≤ 4 words goes whole, a longer one gives its meaningful words (dueKey, js/duewords.js).
//   «Это новый чат в ChatGPT» — on: the full rules + the chapter format of 4.1–4.3 ({title, level, story:[…]},
//     "practice": false, ≤ CH_MAX_SENTS = 120 phrases); off: a short follow-up for a chat that already has the rules.
// Chips and checkboxes are remembered (ltq_prompt_opts), the topic is not.
// «📊 Скопировать промпт с моим отчётом» — the old way: PLAYER_PROMPT.md + the report of the lessons not sent yet
// (js/report.js reportFor / unsentGroups); they are marked 📨 sent, as on the finish screen.
const PROMPT_STYLES = [
  ["daily", "💬 Повседневный диалог", "повседневный диалог: живые реплики героев в обычной ситуации"],
  ["humor", "😄 История с юмором", "история с юмором: смешная ситуация и неожиданный поворот"],
  ["city", "🏙 Путешествие / город", "путешествие / город: вокзал, улицы, магазины, кафе, люди вокруг"],
  ["detective", "🕵 Детектив / интрига", "детектив / интрига: загадка, подозреваемые, развязка в конце"],
  ["tale", "🧚 Сказка", "сказка: волшебные герои, простой сюжет, мораль в конце"],
];
const PROMPT_SIZES = [
  ["lesson", "📄 Короткий урок (~10 фраз)", "короткий урок: 8–12 фраз"],
  ["chapter", "📖 Целая глава (~1 страница)", "целая глава: примерно 1 страница, 25–40 фраз"],
];
const PROMPT_LEVELS = ["auto", "A1", "A2", "B1", "B2"];
const PROMPT_WORDS_MAX = 8, PROMPT_OPTS_KEY = "ltq_prompt_opts";
// what the prompt is for (one switch; task 8 adds «продолжить главу»): a new story / my own text (js/owntext.js)
const PROMPT_MODES = [["new", "✨ Новая история"], ["own", "📝 Мой текст"], ["cont", "➕ Продолжить главу"]];
// «➕ Продолжить главу» (task 8): the chapter + its last phrases go into the prompt (ChatGPT writes on); copying the
// prompt presets «Куда: ➕ В главу …» of the import (js/append.js). An own text for a chapter: «📝 Мой текст» + «Куда»
// (the chapter is NOT given to ChatGPT then — the text stays strictly the player's).
let promptCtx = null;
async function loadPromptCtx(key){
  const g = appendTargets().find(x => x.key === key);
  if (!g){ promptCtx = null; return updatePromptText(); }
  promptCtx = {key, title: g.title, level: g.level, last: []};
  updatePromptText();
  try { const L = await loadLesson(g.lessons[g.lessons.length - 1]); if (promptCtx && promptCtx.key === key){ promptCtx.last = L.sentences.slice(-8).map(s => s.tg); updatePromptText(); } } catch(e){}
}
let promptMode = "new", promptPart = 1;

const promptOpts = () => ({style: "daily", level: "auto", size: "lesson", weave: true, fresh: true, ...store.get(PROMPT_OPTS_KEY, {})});

// ---------- «Авто» level ----------
function autoLevel(){
  const g = vocabGoal(vocabCounts().learned);
  let lv = g ? g[0] : "C2";
  const s = [...(progress.sessions || [])].reverse().find(x => (x.pct || 0) >= 80 && CEFR.includes(String(x.level || "").toUpperCase()));
  if (s && levelRank(String(s.level).toUpperCase()) > levelRank(lv)) lv = String(s.level).toUpperCase();
  return levelRank(lv) > levelRank("B2") ? "B2" : lv;
}

// ---------- problem words ----------
function promptWords(max = PROMPT_WORDS_MAX){
  const today = SRS.dayKey(), cards = Object.values(SRS.deck);
  const probs = cards.filter(isProblem).sort((a, b) => b.error_count - a.error_count);
  const due = cards.filter(c => !isProblem(c) && c.next_review && c.next_review <= today).sort((a, b) => a.next_review.localeCompare(b.next_review));
  const out = [], seen = new Set();
  const put = (item, key) => { if (out.length < max && !seen.has(key)){ seen.add(key); out.push(item); } };
  [...probs, ...due].forEach(c => {
    const ws = tokens(c.tg).filter(w => /\p{L}/u.test(w));
    if (!ws.length) return;
    if (ws.length <= 4) put(c.tg.trim().replace(/[.!?…]+$/, ""), norm(c.tg));
    else ws.forEach(w => { const k = dueKey(w); if (k) put(k, k); });
  });
  return out;
}

// ---------- the texts ----------
const PROMPT_EXAMPLE = {
  title: "📖 Raktai po kilimėliu",
  level: "A2",
  story: [
    {lt: "Jonas grįžta namo vėlai vakare.", ru: "Йонас возвращается домой поздно вечером.", scene: "night", emoji: ["👨", "🌙", "🏠"],
     words: {Jonas: "Йонас (имя)", "grįžta": "возвращается (grįžti)", namo: "домой", "vėlai": "поздно", vakare: "вечером — местн. п. (vakaras)"}},
    {lt: "Kur mano raktai?", ru: "Где мои ключи?", scene: "home", emoji: ["🤔", "🔑"],
     words: {Kur: "где", mano: "мой, мои", raktai: "ключи — им. п. мн. ч. (raktas)"}, note: "kur? — где?"},
    {lt: "Kaimynė žiūri pro langą.", ru: "Соседка смотрит в окно.", scene: "home", emoji: ["👵", "🪟"], practice: false,
     words: {"Kaimynė": "соседка", "žiūri": "смотрит (žiūrėti)", pro: "через, сквозь (+ вин. п.)", "langą": "окно — вин. п. (langas)"}}
  ]
};
function promptParts(o){
  const style = PROMPT_STYLES.find(s => s[0] === o.style) || PROMPT_STYLES[0];
  const size = PROMPT_SIZES.find(s => s[0] === o.size) || PROMPT_SIZES[0];
  const level = o.level === "auto" ? autoLevel() : o.level;
  return {style: style[2], size: size[2], level, topic: String(o.topic || "").trim(), words: o.weave ? promptWords() : []};
}
function buildPrompt(o){
  const p = promptParts(o), L = [], c = o.cont;
  if (c && CEFR.includes(c.level)) p.level = c.level;
  const contLines = !c ? [] : [`Это ПРОДОЛЖЕНИЕ главы «${c.title}»: те же герои и место, сюжет идёт дальше с того, чем кончилась глава. "title" — «${c.title}».`]
    .concat(c.last.length ? ["Последние фразы главы:", ...c.last.map(x => "  " + x)] : []);
  const wordsLine = p.words.length ? `Естественно вплети в сюжет мои слабые слова (можно в другой форме, если так нужно по грамматике): ${p.words.join(", ")}.` : "";
  if (!o.fresh){
    L.push(c ? "Дай продолжение главы для LT Quest — в том же формате JSON, что и раньше ({title, level, story:[…]})." : "Дай новую историю для LT Quest — в том же формате JSON, что и раньше ({title, level, story:[…]}).");
    contLines.forEach(x => L.push(x));
    L.push(`Стиль: ${p.style}.`);
    L.push(`Уровень: ${p.level}. Объём: ${p.size}.`);
    if (p.topic) L.push(`О чём: ${p.topic}.`);
    if (wordsLine) L.push(wordsLine);
    L.push("Ответь одним блоком ```json, без лишнего текста.");
    return L.join("\n");
  }
  L.push("Ты — мой учитель литовского для игры LT Quest (https://greatgleb.github.io/lt-quest/). Сам ты в игру не заходишь: ты пишешь новую историю в формате JSON, я вставляю её в игру. Игра сначала даёт прочитать историю целиком, потом тренирует её по фразам.");
  L.push("");
  L.push("## Что написать");
  contLines.forEach(x => L.push(x.startsWith("  ") ? x : "- " + x));
  L.push(`- Стиль: ${p.style}.`);
  L.push(`- Уровень: ${p.level} — слова и грамматика под этот уровень.`);
  L.push(`- Объём: ${p.size}. Никогда не больше ${CH_MAX_SENTS} фраз.`);
  if (p.topic) L.push(`- О чём: ${p.topic}.`);
  if (wordsLine) L.push(`- ${wordsLine}`);
  L.push("- Связный сюжет: герои, место, что случилось, чем кончилось. Фразы строго в порядке рассказа, по 3–12 слов.");
  L.push("");
  L.push("## Формат — ОДИН блок ```json, строго так:");
  L.push("```json");
  L.push(JSON.stringify(PROMPT_EXAMPLE, null, 2));
  L.push("```");
  L.push("");
  L.push("## Правила");
  L.push('- "title" — название истории с эмодзи. "level" — A1 / A2 / B1 / B2.');
  L.push('- "story" — массив фраз. Каждая фраза: "lt", "ru" (естественный перевод), "scene", "emoji", "words", по желанию "note".');
  L.push('- "scene" — строго одно из: cafe, forest, home, city, lake, shop, street, school, night, beach, work.');
  L.push('- "emoji" — 2–4 эмодзи, которые вместе рисуют смешную картинку к фразе.');
  L.push('- "words" — КАЖДОЕ слово фразы ровно в той форме, как в "lt" (с той же заглавной буквой, без знаков препинания). Для падежных форм — падеж и начальная форма, для глаголов — инфинитив.');
  L.push('- "note" — необязательно: одно короткое правило, если во фразе важная грамматика.');
  L.push('- "practice": false — для фоновых фраз (описание, ремарка автора, длинная фраза выше моего уровня): их я только читаю, без упражнений. Главные реплики и фразы с моими словами — без этого поля. Фоновых — не больше трети.');
  L.push("- Литовские буквы ą č ę ė į š ų ū ž — всегда правильно. Перепроверь грамматику.");
  L.push("- JSON валидный: двойные кавычки, без комментариев.");
  L.push("");
  L.push("После JSON — максимум 1–2 строки: какие мои слабые слова есть в истории. Дальше я буду просить новые истории короткими сообщениями — отвечай в том же формате. Отвечай по-русски.");
  return L.join("\n");
}

// ---------- the sheet ----------
function promptChips(id, list, cur){
  return `<div class="chips" id="${id}">${list.map(([v, label]) => `<button type="button" data-v="${v}" class="${v === cur ? "on" : ""}">${label}</button>`).join("")}</div>`;
}
function renderPromptSheet(){
  $("#promptMode").innerHTML = PROMPT_MODES.map(([v, label]) => `<button type="button" data-mode="${v}" class="${v === promptMode ? "on" : ""}" aria-pressed="${v === promptMode}">${label}</button>`).join("");
  $("#promptMode").querySelectorAll("button").forEach(b => b.onclick = () => { promptMode = b.dataset.mode; renderPromptSheet(); });
  $("#promptNewBox").classList.toggle("hidden", promptMode === "own");
  $("#promptContBox").classList.toggle("hidden", promptMode !== "cont");
  $("#promptLevelRow").classList.toggle("hidden", promptMode === "cont");    // the chapter's level
  if (promptMode === "cont"){
    const ts = appendTargets(), sel = $("#promptCh"), cur = promptCtx ? promptCtx.key : sel.value;
    sel.innerHTML = ts.length ? ts.map(g => `<option value="${esc(g.key)}">${esc(g.title)} · ${g.single ? "отдельный урок" : g.lessons.length + " " + plural(g.lessons.length, "урок", "урока", "уроков")} · ${esc(g.level || "")}</option>`).join("")
      : `<option value="">Пока нет своих уроков и глав</option>`;
    if (ts.some(g => g.key === cur)) sel.value = cur;
    if (!promptCtx || promptCtx.key !== sel.value) loadPromptCtx(sel.value);
  }
  $("#promptOwnBox").classList.toggle("hidden", promptMode !== "own");
  $("#promptReport").classList.toggle("hidden", promptMode !== "new");
  if (promptMode === "own"){ renderOwnBox(); return updatePromptText(); }
  const o = promptOpts(), words = promptWords();
  const levels = PROMPT_LEVELS.map(v => [v, v === "auto" ? `Авто · ${autoLevel()}` : v]);
  $("#promptStyle").outerHTML = promptChips("promptStyle", PROMPT_STYLES, o.style);
  $("#promptLevel").outerHTML = promptChips("promptLevel", levels, o.level);
  $("#promptSize").outerHTML = promptChips("promptSize", PROMPT_SIZES, o.size);
  const weave = $("#promptWeave");
  weave.disabled = !words.length; weave.checked = !!words.length && o.weave;
  $("#promptWeaveNote").textContent = words.length ? `(${words.length}: ${words.slice(0, 3).join(", ")}${words.length > 3 ? "…" : ""})` : "— пока нет: появятся после ошибок в уроках";
  $("#promptFresh").checked = o.fresh;
  [["promptStyle", "style"], ["promptLevel", "level"], ["promptSize", "size"]].forEach(([id, k]) =>
    $("#" + id).querySelectorAll("button").forEach(b => b.onclick = () => savePromptOpt(k, b.dataset.v)));
  updatePromptText();
}
function savePromptOpt(k, v){
  store.set(PROMPT_OPTS_KEY, {...store.get(PROMPT_OPTS_KEY, {}), [k]: v});
  renderPromptSheet();
}
// «📝 Мой текст»: how many phrases / parts, the part chips (a part already accepted gets ✅)
function renderOwnBox(){
  const s = ownSetText($("#promptOwn").value), info = $("#promptOwnInfo"), chips = $("#promptParts");
  if (!s){ info.textContent = ""; chips.classList.add("hidden"); return; }
  const n = s.parts.length, cnt = s.parts.reduce((a, p) => a + p.length, 0);
  if (promptPart > n) promptPart = 1;
  info.innerHTML = cnt < 2 ? "Нужно хотя бы 2 предложения." : `${cnt} ${plural(cnt, "фраза", "фразы", "фраз")}${s.title ? ` · название «${esc(s.title)}»` : ""}`
    + (n > 1 ? ` · ${n} части по ~${Math.ceil(cnt / n)} — по одному промпту на часть, глава появится после последней` : "")
    + (s.total > cnt ? `<br>✂️ Текст длиннее ${CH_MAX_SENTS} фраз — взяли первые ${CH_MAX_SENTS}.` : "");
  chips.classList.toggle("hidden", n < 2);
  chips.innerHTML = n < 2 ? "" : s.parts.map((_, i) => `<button type="button" data-part="${i + 1}" class="${i + 1 === promptPart ? "on" : ""}">${s.got && s.got[i + 1] ? "✅ " : ""}Часть ${i + 1}</button>`).join("");
  chips.querySelectorAll("button").forEach(b => b.onclick = () => { promptPart = +b.dataset.part; renderOwnBox(); updatePromptText(); });
}
function currentPrompt(){
  if (promptMode === "own"){ const s = ownState(); return s ? buildOwnPrompt(s, promptPart) : ""; }
  if (promptMode === "cont") return promptCtx ? buildPrompt({...promptOpts(), weave: $("#promptWeave").checked, topic: $("#promptTopic").value, cont: promptCtx}) : "";
  return buildPrompt({...promptOpts(), weave: $("#promptWeave").checked, topic: $("#promptTopic").value});
}
function updatePromptText(){ $("#promptBox").value = currentPrompt(); }
function openPrompt(mode, part){
  if (mode === "own" || mode === "new" || mode === "cont") promptMode = mode;
  if (mode === "own") promptPart = part || 1;
  { const s = ownState(); if (s && !$("#promptOwn").value.trim()) $("#promptOwn").value = s.text; }   // kept parts: the text is back
  $("#promptCopy").textContent = "📋 Скопировать промпт";
  renderPromptSheet();
  $("#promptSheet").classList.remove("hidden");
}
function closePrompt(){ $("#promptSheet").classList.add("hidden"); }
function flash(btn, text){
  const old = btn.dataset.label || (btn.dataset.label = btn.textContent);
  btn.textContent = text; clearTimeout(btn._t); btn._t = setTimeout(() => { btn.textContent = old; }, 2200);
}
$("#promptClose").onclick = closePrompt;
$("#promptSheet").onclick = e => { if (e.target.id === "promptSheet") closePrompt(); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#promptSheet").classList.contains("hidden")) closePrompt(); });
$("#promptWeave").onchange = e => { store.set(PROMPT_OPTS_KEY, {...store.get(PROMPT_OPTS_KEY, {}), weave: e.target.checked}); updatePromptText(); };
$("#promptFresh").onchange = e => { store.set(PROMPT_OPTS_KEY, {...store.get(PROMPT_OPTS_KEY, {}), fresh: e.target.checked}); updatePromptText(); };
$("#promptTopic").oninput = updatePromptText;
$("#promptOwn").oninput = () => { renderOwnBox(); updatePromptText(); };
$("#promptCh").onchange = e => loadPromptCtx(e.target.value);
$("#promptCopy").onclick = async e => {
  const t = currentPrompt(); $("#promptBox").value = t;
  if (!t){ flash(e.target, promptMode === "cont" ? "Сначала выбери главу" : "Сначала вставь свой текст"); return; }
  if (promptMode === "cont" && promptCtx){ renderAppendTo(); $("#appendTo").value = promptCtx.key; }   // the answer goes into that chapter
  if (await copyText(t)) flash(e.target, "✅ Скопировано — вставь в ChatGPT");
  else { $("#promptMore").open = true; $("#promptBox").select(); flash(e.target, "Выделено ниже — нажми Ctrl+C"); }
};
$("#promptReport").onclick = async e => {
  const btn = e.target;
  try {
    const r = await fetch("PLAYER_PROMPT.md"); if (!r.ok) throw 0;
    const groups = unsentGroups(), base = (await r.text()).trim();
    if (!groups.length){ flash(btn, await copyText(base) ? "✅ Скопировано (новых отчётов нет)" : "⚠️ не скопировалось"); return; }
    if (await copyAndMark(base + "\n\n" + reportFor(groups), groups, btn)) renderUnsent();
  } catch(_){ flash(btn, "⚠️ не получилось загрузить промпт"); }
};
