// LT Quest — «📝 Мой текст» (decision 7, answers 5а, 6а): the player's OWN Lithuanian text → a prompt → ChatGPT's JSON
// strictly from that text. ChatGPT may only split long sentences and fix typos / restore Lithuanian letters, and must
// list every fix in "fixes" [{was, now, why}] — the game shows that list after the import (the server doesn't keep it).
// A long text goes in parts of ~40 phrases (one prompt each, at most 120 phrases in all = the chapter limit); the parts'
// answers are kept in this browser («✅ Часть 1 из 3 принята», home card «📄 Твой текст: 1 из 3 — продолжить») and the
// chapter is created at once after the last one. The import check: the joined "lt" of the answer = the source part
// (spaces / quotes / dashes ignored) after its listed fixes; otherwise the differences are shown: «Добавить как есть»
// or copy a «верни строго мой текст» message. Source + parts: localStorage ltq_owntext (guest and logged-in alike).
const OWN_KEY = "ltq_owntext", OWN_PART = 40;
const ownKey = () => ckey(OWN_KEY);
// Я2: parts kept before (lt / ru) are read as tg / nt
const ownState = () => { const s = store.get(ownKey(), null); if (s && s.got) Object.keys(s.got).forEach(k => { s.got[k] = normPack(s.got[k], {course: CURRENT_COURSE}); }); return s; };
// the text → {title, sents, total, parts:[[sentence…]…]}; ≤ CH_MAX_SENTS phrases, parts of ~40 on sentence boundaries
function ownSplit(text){
  const {title, sents, total} = splitStory(text);
  const n = Math.max(1, Math.ceil(sents.length / OWN_PART)), size = Math.ceil(sents.length / n), parts = [];
  for (let i = 0; i < sents.length; i += size) parts.push(sents.slice(i, i + size));
  return {title, sents, total, parts};
}
// the text box of the prompt sheet changed → a new source (the answers of an older text are dropped)
function ownSetText(text){
  const t = String(text || "").trim(), s = ownState();
  if (!t) return s;                                     // an empty box (after a reload…) never wipes the kept parts
  if (s && s.text === t) return s;
  if (s && Object.keys(s.got || {}).length && !confirm(`Это другой текст. Забыть принятые части прежнего (${Object.keys(s.got).length} из ${s.parts.length})?`)){
    $("#promptOwn").value = s.text; return s; }
  const {title, parts, total} = ownSplit(t);
  const ns = {text: t, title, parts, total, got: {}, at: Date.now()};
  store.set(ownKey(), ns); return ns;
}
function buildOwnPrompt(s, k){
  const n = s.parts.length, part = s.parts[k - 1] || [], L = [];
  L.push("Ты помогаешь мне учить литовский в игре LT Quest (https://greatgleb.github.io/lt-quest/). Я даю СВОЙ литовский текст — сделай из него урок в формате JSON. Игра сначала даёт прочитать текст целиком, потом тренирует его по фразам.");
  if (n > 1) L.push(k === 1 ? `Это часть 1 из ${n} моего текста. Остальные части я пришлю следующими сообщениями в этот же чат — на каждую отвечай отдельным JSON.`
    : `Это часть ${k} из ${n} моего текста (предыдущие уже были). Правила те же — повторяю их полностью.`);
  L.push("");
  L.push("## Главное правило: текст мой — строго как есть");
  L.push('- Каждое предложение моего текста — в "story", в том же порядке. Ничего не добавляй, не пропускай, не пересказывай, не упрощай, не меняй слова.');
  L.push("- Можно только РАЗБИТЬ: предложение длиннее 180 знаков раздели по запятой (или перед «ir», «bet») на 2–3 фразы, слова не трогая. Знаки препинания и заглавные буквы не меняй: запятая остаётся в конце первой части, вторая начинается с той же (маленькой) буквы.");
  L.push('- Опечатки и пропущенные литовские буквы (a вместо ą, s вместо š, e вместо ė…) — исправь, но КАЖДОЕ исправление перечисли в "fixes": {"was": "как было", "now": "как стало", "why": "коротко почему"}. Каждое исправленное место — отдельной записью; "was" — ровно как в моём тексте (лучше 2–3 слова вместе с соседними). Больше ничего не меняй. Нет исправлений — "fixes": [].');
  L.push("- Не вплетай мои слабые слова и прошлые ошибки из других разговоров — только этот текст.");
  L.push("");
  L.push(`## Мой текст${n > 1 ? ` — часть ${k} из ${n}` : ""} (между строками <<<ТЕКСТ и ТЕКСТ>>>)`);
  L.push("<<<ТЕКСТ");
  L.push(part.join(" "));
  L.push("ТЕКСТ>>>");
  L.push("");
  L.push("## Формат — ОДИН блок ```json, строго так:");
  L.push("```json");
  L.push(JSON.stringify({title: s.title ? "📖 " + s.title : "📖 Название по смыслу текста", level: "A2", part: k, parts: n,
    fixes: [{was: "Labas rytas, as Jonas.", now: "Labas rytas, aš Jonas.", why: "буква š"}],
    story: [{lt: "Labas rytas, aš Jonas.", ru: "Доброе утро, я Йонас.", scene: "home", emoji: ["👋", "🌅", "👨"],
      words: {Labas: "добрый", rytas: "утро", "aš": "я", Jonas: "Йонас (имя)"}}]}, null, 2));
  L.push("```");
  L.push("");
  L.push("## Правила");
  L.push(`- "title" — ${s.title ? `«${s.title}» с эмодзи впереди (это первая строка моего текста — в "story" её не включай)` : "короткое название по смыслу текста, с эмодзи"}${n > 1 ? "; во всех частях одно и то же" : ""}. "level" — честная оценка A1–C2 по тексту. "part" / "parts" — ${k} / ${n}.`);
  L.push('- "story" — фразы моего текста. Каждая: "lt", "ru" (естественный перевод), "scene", "emoji", "words", по желанию "note".');
  L.push('- "scene" — строго одно из: cafe, forest, home, city, lake, shop, street, school, night, beach, work.');
  L.push('- "emoji" — 2–4 эмодзи, которые вместе рисуют картинку к фразе.');
  L.push('- "words" — КАЖДОЕ слово фразы ровно в той форме, как в "lt" (с той же заглавной буквой, без знаков препинания). Для падежных форм — падеж и начальная форма, для глаголов — инфинитив.');
  L.push('- "note" — необязательно: одно короткое правило, если во фразе важная грамматика.');
  L.push('- "practice": false — для длинных фоновых фраз выше моего уровня: их я только читаю, без упражнений. Не больше трети.');
  L.push("- JSON валидный: двойные кавычки, без комментариев. Ответь только этим блоком.");
  return L.join("\n");
}

// ---------- the import check ----------
// spaces, quote / dash / ellipsis styles and spaces before punctuation don't count
const ownNorm = t => String(t || "").replace(/[„“”«»"]/g, '"').replace(/[‘’‚`]/g, "'").replace(/[–—−]/g, "-").replace(/…/g, "...")
  .replace(/\s+/g, " ").replace(/ ([,.!?;:)"])/g, "$1").replace(/\( /g, "(").trim();
// word-level differences (LCS), up to `max`: [{was, now}]
function ownDiff(a, b, max = 5){
  const A = a.split(" "), B = b.split(" "), n = A.length, m = B.length;
  if (n * m > 4e6) return [{was: "…", now: "текст сильно отличается"}];
  const D = Array.from({length: n + 1}, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i][j] = A[i] === B[j] ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
  const out = []; let i = 0, j = 0, was = [], now = [];
  const flush = () => { if (was.length || now.length){ out.push({was: was.join(" "), now: now.join(" ")}); was = []; now = []; } };
  while (i < n || j < m){
    if (i < n && j < m && A[i] === B[j]){ flush(); i++; j++; }
    else if (j < m && (i === n || D[i][j + 1] >= D[i + 1][j])) now.push(B[j++]);
    else was.push(A[i++]);
  }
  flush();
  return out.slice(0, max).concat(out.length > max ? [{was: "", now: `…и ещё ${out.length - max}`}] : []);
}
function ownCheckPart(src, d){
  let s = ownNorm(src);
  // a fix = a whole word / phrase, in every place it stands (not inside another word: «as» → «aš» must not touch «Kasdien»)
  const esc_ = x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  (d.fixes || []).forEach(f => { const w = ownNorm(f && f.was), n = ownNorm(f && f.now);
    // no look-behind (Safari < 16.4): the char before is captured and put back
    if (w) s = s.replace(new RegExp("(^|[^\\p{L}\\p{N}])" + esc_(w) + "(?![\\p{L}\\p{N}])", "gu"), (_, pre) => pre + n); });
  const got = ownNorm((d.story || []).map(x => x && x.tg).filter(Boolean).join(" "));
  return got === s ? [] : ownDiff(s, got);
}
const ownRaw = raw => { try { const t = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, ""), a = t.indexOf("{"), b = t.lastIndexOf("}"); return normPack(JSON.parse(t.slice(a, b + 1)), {course: CURRENT_COURSE}); } catch(e){ return null; } };
let ownForce = false;
// called by «▶ Добавить и играть» (js/home.js) with the parsed chapters: {chs, fixes, note} to go on, or null = stop here
function ownImport(raw, chs){
  const d = ownRaw(raw);
  if (!d || !Array.isArray(d.story) || !(Array.isArray(d.fixes) || d.part)) return {chs, fixes: []};   // not an own-text answer
  const s = ownState(), err = $("#loadErr"), fixes = (d.fixes || []).filter(f => f && (f.was || f.now));
  if (!s && (+d.parts || 1) > 1){ err.innerHTML = `⚠️ Это часть ${+d.part || "?"} из ${+d.parts} длинного текста, а сам текст вставлен не в этом браузере. Открой «📋 Промпт для ChatGPT» → «📝 Мой текст» здесь, вставь текст и пришли части отсюда.`; return null; }
  if (!s) return {chs, fixes, done(){}, note: "Исходного текста нет в этом браузере — сверку пропустили."};
  const n = s.parts.length, k = Math.max(1, Math.min(n, +d.part || 1));
  if ((+d.parts || 1) !== n){ err.innerHTML = `⚠️ Это ответ на другой текст: в нём ${+d.parts || 1} ч., а в твоём тексте ${n}. Открой «📋 Промпт для ChatGPT» → «📝 Мой текст» и скопируй промпт заново.`; return null; }
  const long = d.story.map(x => x && x.tg || "").filter(x => x.length > 200);
  const diff = ownForce ? [] : ownCheckPart(s.parts[k - 1].join(" "), d).concat(long.map(x => ({was: "", now: x.slice(0, 60) + "…", long: true})));
  ownForce = false;
  if (diff.length){
    const onlyLong = diff.every(x => x.long);
    err.innerHTML = `⚠️ ${onlyLong ? "В ответе слишком длинная фраза" : "ChatGPT изменил твой текст — и не перечислил это в «fixes»"}${n > 1 ? ` (часть ${k} из ${n})` : ""}:<ul class="own-diff">${diff.map(x =>
      `<li>${x.long ? `<b>${esc(x.now)}</b> <i>(фраза длиннее 200 знаков — игра её обрежет; попроси разбить)</i>` : `${x.was ? `<s>${esc(x.was)}</s>` : ""}${x.was && x.now ? " → " : ""}${x.now ? `<b>${esc(x.now)}</b>${x.was ? "" : " <i>(лишнее)</i>"}` : x.was ? " <i>(пропущено)</i>" : ""}`}</li>`).join("")}</ul>
      <div class="row"><button class="btn small" id="ownAsIs" type="button">Добавить как есть</button><button class="btn ghost small" id="ownAsk" type="button">📋 Попросить ChatGPT вернуть мой текст</button></div>`;
    err.scrollIntoView({block: "center", behavior: "smooth"});
    $("#ownAsIs").onclick = () => { ownForce = true; $("#loadBtn").click(); };
    $("#ownAsk").onclick = async e => {
      const ch = diff.filter(x => !x.long && (x.was || x.now)), lg = diff.filter(x => x.long);
      const t = (ch.length ? `В JSON ты изменил мой текст, а в "fixes" этого нет: ${ch.map(x => `«${x.was}» → «${x.now}»`).join("; ")}. ` : "")
        + (lg.length ? `Фразы длиннее 200 знаков раздели по запятой: ${lg.map(x => `«${x.now}»`).join("; ")}. ` : "")
        + `Верни строго мой текст${n > 1 ? ` (часть ${k} из ${n})` : ""}: только разбивка длинных предложений и исправления, перечисленные в "fixes". Тот же формат JSON.`;
      flash(e.target, await copyText(t) ? "✅ Скопировано — вставь в ChatGPT" : "⚠️ не скопировалось");
    };
    return null;
  }
  const done = () => { store.set(ownKey(), null); renderOwnCard(); };
  if (n === 1) return {chs, fixes, done};
  s.got[k] = {title: d.title, level: d.level, story: d.story, fixes}; store.set(ownKey(), s);
  const have = Object.keys(s.got).length;
  if (have < n){
    const next = s.parts.findIndex((_, i) => !s.got[i + 1]) + 1;
    $("#packInput").value = ""; err.textContent = "";
    toast(`✅ Часть ${k} из ${n} принята${fixes.length ? ownFixesLine(fixes) : ""}<br>Дальше — часть ${next}: «📋 Промпт для ChatGPT» → «📝 Мой текст» → «Часть ${next}».`);
    renderOwnCard(); return null;
  }
  // the last part: one chapter of all the parts, at once (answer 6а)
  const all = [], allFixes = [];
  for (let i = 1; i <= n; i++){ all.push(...s.got[i].story.filter(x => x && x.tg && x.nt)); allFixes.push(...(s.got[i].fixes || [])); }
  const first = s.got[1];
  // the source stays until the chapter is in (a day limit / no connection → paste the last part again: the server
  // skips the lessons already added and adds the rest)
  return {chs: [{title: String(first.title || s.title || "Мой текст"), level: first.level || "", story: true, source: "", sentences: all}], fixes: allFixes, done};
}
const ownFixesLine = fixes => `<br>✏️ ChatGPT исправил: ${fixes.slice(0, 6).map(f => `${esc(f.was || "")} → <b>${esc(f.now || "")}</b>${f.why ? ` (${esc(f.why)})` : ""}`).join("; ")}${fixes.length > 6 ? ` …и ещё ${fixes.length - 6}` : ""}`;

// ---------- home card: «📄 Твой текст: 1 из 3 — продолжить» ----------
function renderOwnCard(){
  const c = $("#ownCard"), s = ownState(); if (!c) return;
  const have = s && s.parts.length > 1 ? Object.keys(s.got || {}).length : 0;
  c.classList.toggle("hidden", !have);
  if (!have) return;
  const n = s.parts.length, next = s.parts.findIndex((_, i) => !s.got[i + 1]) + 1;
  if (!next){                       // all parts are in, the chapter didn't go through (a day limit / no connection)
    c.innerHTML = `<div class="row"><div style="flex:1 1 200px;min-width:0"><b>📄 Твой текст: все ${n} части приняты</b><br><span class="muted" style="font-size:13px">Глава не добавилась — вставь последнюю часть ещё раз (можно завтра, если упёрся в лимит)</span></div>
      <span class="row" style="flex:none;gap:6px"><button class="btn small" id="ownGo" type="button">➕ Новый →</button><button class="btn ghost small" id="ownDrop" type="button" title="Забыть этот текст" aria-label="Забыть этот текст">✕</button></span></div>`;
    $("#ownGo").onclick = () => { setTab("add"); $("#packInput").focus(); };
    $("#ownDrop").onclick = () => { if (confirm("Забыть этот текст и принятые части?")){ store.set(ownKey(), null); renderOwnCard(); } };
    return;
  }
  c.innerHTML = `<div class="row"><div style="flex:1 1 200px;min-width:0"><b>📄 Твой текст: ${have} из ${n}</b><br><span class="muted" style="font-size:13px">${esc(s.title || s.parts[0][0])} · глава появится после части ${n}</span></div>
    <span class="row" style="flex:none;gap:6px"><button class="btn small" id="ownGo" type="button">Часть ${next} →</button><button class="btn ghost small" id="ownDrop" type="button" title="Забыть этот текст" aria-label="Забыть этот текст">✕</button></span></div>`;
  $("#ownGo").onclick = () => openPrompt("own", next);
  $("#ownDrop").onclick = () => { if (confirm("Забыть этот текст и принятые части?")){ store.set(ownKey(), null); renderOwnCard(); } };
}
