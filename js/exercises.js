// LT Quest — step screens: scene, story reading, learn / match / build / type

function sceneHTML(s){
  const bg = "bg-" + (["cafe","forest","home","city","lake","shop","street","school","night","beach","work"].includes(s.scene)?s.scene:"default");
  const sky = {forest:"☀️",lake:"☀️",beach:"☀️",city:"☁️",street:"☁️",night:"🌙"}[s.scene]||"";
  const items = (s.emoji&&s.emoji.length?s.emoji:["💬"]).slice(0,5);
  return `<div class="scene ${bg}">${sky?`<span class="sky">${sky}</span>`:""}${items.map(e=>`<span class="it">${esc(e)}</span>`).join("")}</div>`;
}
function wireScene(){ document.querySelectorAll(".scene .it").forEach(el=>el.onclick=()=>{el.classList.remove("pop");void el.offsetWidth;el.classList.add("pop")}) }
// dw: dueWords() (duewords.js) — ⚠️ / 🔁 / «освежено» words, ≤ 3 per sentence (focusMarks); reading screens only
// Keyboard (js/ui.js «words by keyboard»): every word is role=button; roving tabindex — one Tab stop per phrase (its
// first word tabindex=0, the rest -1), ←/→ go word by word inside the phrase, Enter / Space = the tap.
function tgWords(s, dw){
  const marks = dw ? focusMarks(s.tg, dw) : null;
  let first = true;
  return s.tg.split(/(\s+)/).map(part=>{
    if (/^\s+$/.test(part)) return part;
    if (!isWordPart(part)) return esc(part);       // a dialogue dash: plain text, not a word to tap
    const w = part.replace(/^[„"«(]+|[.,!?;:…"»“)]+$/g,"");
    const m = wordMark(s, w, marks);
    const data = !m ? "" : m.cls === "prob" ? ` data-err="${m.err}"` : ` data-due="${esc(m.tg)}"`;
    const tab = first ? 0 : -1; first = false;
    return `<span class="w${m?" "+m.cls:""}" data-w="${esc(w)}"${data} role="button" tabindex="${tab}">${esc(part)}</span>`;
  }).join("");
}
function wireWords(s){
  document.querySelectorAll(".tg .w").forEach(el=>el.onclick=()=>{
    document.querySelectorAll(".tg .w").forEach(x=>x.classList.remove("on")); el.classList.add("on");
    const g = glossFor(s, el.dataset.w);
    $("#gloss").textContent = el.dataset.w + " — " + (g || "спроси у ChatGPT 🙂") + dueGloss(el);
    say(el.dataset.w);
  });
}

// ---------- story reading ----------
// One story view for the 📖 read step of a lesson (renderRead) and for «📖 Читать всю главу» (js/reader.js):
// storyHTML(sents, dw) = the phrases (🔊 · words · RU), wireStory(root, sents) = taps, «▶ Слушать всю…» and
// «Показать весь перевод» inside root ([data-story-play], [data-story-ru], .gloss). The phrase being voiced: storyCtx.
let storyRun = 0, storyCtx = null;
function sayAsync(text){            // resolves when this phrase has finished (all its pieces) or was interrupted
  return Promise.resolve(say(text));
}
function markPlaying(k){ if (storyCtx) storyCtx.root.querySelectorAll(".sent").forEach(el=>el.classList.toggle("playing", +el.dataset.k === k)); }
function stopStory(){
  storyRun++; markPlaying(-1);
  if (storyCtx && storyCtx.btn) storyCtx.btn.textContent = storyCtx.label;
}
async function playStory(from){
  const run = ++storyRun, {root, sents, btn} = storyCtx;
  btn.textContent = "⏹ Стоп";
  for (let k = from; k < sents.length; k++){
    if (run !== storyRun) return;
    markPlaying(k);
    const el = root.querySelector(`.sent[data-k="${k}"]`);
    if (el) el.scrollIntoView({block:"nearest", behavior:"smooth"});
    await sayAsync(sents[k].tg);
    if (run !== storyRun) return;
    await new Promise(r=>setTimeout(r, 400));
  }
  if (run === storyRun) stopStory();
}
function storyHTML(sents, dw){
  return `<div class="story">${sents.map((s,k)=>`<div class="sent" data-k="${k}">
        <button class="sbtn sndbtn" data-say="${k}" title="Озвучить фразу">🔊</button>
        <div class="sbody"><div class="tg slt">${(s.emoji||[]).length?`<span class="semo">${s.emoji.slice(0,3).map(esc).join("")}</span> `:""}${tgWords(s, dw)}</div>
          <div class="sru hidden">${esc(s.nt)}</div></div>
        <button class="sbtn" data-ru="${k}" title="Перевод">RU</button></div>`).join("")}</div>`;
}
function wireStory(root, sents){
  const btn = root.querySelector("[data-story-play]"), ruBtn = root.querySelector("[data-story-ru]"), gloss = root.querySelector(".gloss");
  storyRun++;
  storyCtx = {root, sents, btn, label: btn.textContent};
  root.querySelectorAll(".sent").forEach(el=>{
    const s = sents[+el.dataset.k];
    el.querySelectorAll(".w").forEach(w=>{ w.setAttribute("aria-haspopup", "dialog"); w.setAttribute("aria-expanded", "false"); });
    el.querySelectorAll(".w").forEach(w=>w.onclick=()=>{
      stopStory();
      root.querySelectorAll(".w.on").forEach(x=>x.classList.remove("on")); w.classList.add("on");
      wordPop(gloss, s, w);                  // js/ui.js: the same «слово — перевод · пометка» text, in a pop-up card
      say(w.dataset.w);
    });
  });
  root.querySelectorAll("[data-say]").forEach(b=>b.onclick=()=>{ stopStory(); markPlaying(+b.dataset.say); say(sents[+b.dataset.say].tg); });
  root.querySelectorAll("[data-ru]").forEach(b=>b.onclick=()=>{
    const nt = b.parentElement.querySelector(".sru"); nt.classList.toggle("hidden"); b.classList.toggle("on", !nt.classList.contains("hidden"));
  });
  ruBtn.onclick = () => {
    const show = ruBtn.textContent.startsWith("Показать");
    root.querySelectorAll(".sru").forEach(x=>x.classList.toggle("hidden", !show));
    root.querySelectorAll("[data-ru]").forEach(x=>x.classList.toggle("on", show));
    ruBtn.textContent = show ? "Скрыть перевод" : "Показать весь перевод";
  };
  btn.onclick = () => { if (btn.textContent.startsWith("⏹")) { stopStory(); stopSound(); } else playStory(0); };
}
function renderRead(){
  const sents = G.pack.sentences;
  $("#stage").innerHTML = `
    <div class="task"><span class="nw">📖 История ·</span> <span class="nw">читай, нажимай на слова и 🔊</span></div>
    <h2 style="margin:2px 0 12px">${titleHTML(G.pack.pack)}</h2>
    <div class="row" style="margin-bottom:12px">
      <button class="btn sndbtn" id="playAllBtn" data-story-play>▶ Слушать всю историю</button>
      <button class="btn ghost small" id="allRuBtn" data-story-ru>Показать весь перевод</button>
      <button class="btn ghost small rs-btn" data-readset aria-haspopup="dialog" aria-expanded="false" aria-label="Настройки чтения" title="Размер текста и интервал">Aa</button>
    </div>
    <div class="due-legend hidden" id="dueLegend"></div>
    ${storyHTML(sents, dueWords())}
    ${G.pack.source==="text"?`<div class="note">🤖 Перевод машинный (Google Translate) — может быть неточным.</div>`:""}
    <div class="gloss sticky" id="gloss" aria-live="polite">Нажми на слово — увидишь перевод</div>
    <div class="row" style="margin-top:12px"><button class="btn" id="nextBtn">Понял историю → упражнения</button></div>`;
  wireStory($("#stage"), sents);
  $("#nextBtn").onclick = advance;
  applySoundUI();
  fillDueLegend();
}

function renderLearn(s){
  $("#stage").innerHTML = `
    <div class="task">🆕 Новое предложение · нажимай на слова</div>
    ${sceneHTML(s)}
    <div class="due-legend hidden" id="dueLegend"></div>
    <div class="tg">${tgWords(s, dueWords())}</div>
    <div class="nt">${esc(s.nt)}</div>
    <div class="gloss" id="gloss" aria-live="polite"></div>
    ${s.note?`<div class="note">💡 ${esc(s.note)}</div>`:""}
    <div class="row" style="margin-top:16px">
      <button class="btn ghost sndbtn" id="sayBtn">🔊 Ещё раз</button>
      <button class="btn ghost sndbtn" id="slowBtn">🐢 Медленно</button>
      <button class="btn" id="nextBtn">Понятно →</button>
    </div>`;
  wireScene(); wireWords(s); fillDueLegend();
  $("#sayBtn").onclick = ()=>say(s.tg);
  $("#slowBtn").onclick = ()=>say(s.tg, true);
  $("#nextBtn").onclick = advance;
  $("#nextBtn").focus();
  applySoundUI();
  say(s.tg);   // new phrase → play it right away (unless sound is off)
}

// ---------- match: "🔗 Соедини пары" — the words of ONE sentence ↔ their translations + 1–2 decoys ----------
// The pairs come from the sentence's own "words"; a tile shows a short translation (cleanGloss), the full one stays
// in the result. A sentence gets this step only with ≥ 3 translated words and at least one decoy (matchable).
const MATCH_MAX = 6;
/** "кофе — род. п. (kava)" → "кофе"; "здравствуйте (вежл./мн.ч.)" → "здравствуйте"; long ones end with "…". */
function cleanGloss(g){
  let t = String(g || "").split(/\s+[—–-]\s+/)[0].replace(/\([^)]*\)/g, " ").split(/[;,]/)[0].replace(/\s+/g, " ").trim();
  return t.length > 22 ? t.slice(0, 21).trim() + "…" : t;
}
/** [{w, tr}] in sentence order: translated words, no repeated word or translation, at most MATCH_MAX (longest kept). */
function matchWords(s){
  const seenW = new Set(), seenT = new Set(), out = [];
  tokens(s.tg).forEach((w, i) => {
    const tr = cleanGloss(glossFor(s, w)), kw = w.toLowerCase(), kt = tr.toLowerCase();
    if (!tr || seenW.has(kw) || seenT.has(kt)) return;
    seenW.add(kw); seenT.add(kt); out.push({w, tr, i});
  });
  if (out.length <= MATCH_MAX) return out;
  const keep = new Set([...out].sort((a, b) => b.w.length - a.w.length).slice(0, MATCH_MAX).map(x => x.i));
  return out.filter(x => keep.has(x.i));
}
/** word indexes (in tokens(lt)) where the player's answer is wrong — for the whole-phrase exercises (сборка /
 *  перевод / короткое «на слух»): these words get the red wavy underline in the solution line.
 *  The same words in another order → the misplaced words; a lost / extra word must not shift the rest (the same
 *  rule as typedWordRes): only the words missing from the answer are marked. */
function wrongWordIdx(got, tg){
  const a = tokens(String(got || "")), b = tokens(tg);
  const counts = arr => { const m = new Map(); arr.forEach(x => { const k = norm(x); m.set(k, (m.get(k) || 0) + 1); }); return m; };
  const ma = counts(a), mb = counts(b);
  const same = ma.size === mb.size && [...ma].every(([k, v]) => mb.get(k) === v);
  const out = [];
  for (let i = 0; i < b.length; i++){
    const k = norm(b[i]);
    if (same ? !(a[i] && norm(a[i]) === k) : !ma.has(k)) out.push(i);
  }
  return out;
}
/** 1 decoy for 3 pairs, 2 for more: translations from other sentences (same lesson first), never equal to a right one. */
function matchDecoys(s, sources, pairs){
  pairs = pairs || matchWords(s);
  const right = new Set(pairs.map(p => p.tr.toLowerCase())), seen = new Set(), cands = [];
  const avg = pairs.reduce((n, p) => n + p.tr.length, 0) / (pairs.length || 1);
  (sources || []).forEach((x, k) => {
    if (!x || x.tg === s.tg) return;
    Object.values(x.words || {}).forEach(g => {
      const tr = cleanGloss(g), kt = tr.toLowerCase();
      if (!tr || right.has(kt) || seen.has(kt)) return;
      seen.add(kt); cands.push({tr, score: -k * 0.01 - Math.abs(tr.length - avg) * 0.1 + Math.random() * 0.5});
    });
  });
  return cands.sort((a, b) => b.score - a.score).slice(0, pairs.length >= 4 ? 2 : 1).map(c => c.tr);
}
const matchable = (s, sources) => { const p = matchWords(s); return p.length >= 3 && matchDecoys(s, sources, p).length > 0; };

function renderMatch(s){
  const pairs = matchWords(s);
  const decoys = s.matchDecoys || matchDecoys(s, G.pack.sentences, pairs);   // review / warm-up: chosen when the round was made
  const right = shuffle([...pairs.map((p, k) => ({tr: p.tr, k})), ...decoys.map(tr => ({tr, k: -1}))]);
  $("#stage").innerHTML = `
    <div class="task">🔗 Соедини пары</div>
    <div class="match-lt">${(s.emoji||[]).length?`<span class="semo">${s.emoji.slice(0,3).map(esc).join("")}</span> `:""}${esc(s.tg)}</div>
    <div class="row" style="margin:8px 0 14px">
      <button class="btn ghost small sndbtn" id="mSay">🔊 Повторить</button>
      <button class="btn ghost small sndbtn" id="mSlow">🐢 Медленно</button>
    </div>
    <div class="match">
      <div class="mcol" id="mLeft">${pairs.map((p, k) => `<button class="mt lt-t" data-k="${k}">${esc(p.w)}</button>`).join("")}</div>
      <div class="mcol" id="mRight">${right.map((r, j) => `<button class="mt" data-j="${j}">${esc(r.tr)}</button>`).join("")}</div>
    </div>
    <div class="match-left muted" id="mLeftNote"></div>
    <div id="fb"></div>`;
  $("#mSay").onclick = () => say(s.tg);
  $("#mSlow").onclick = () => say(s.tg, true);
  applySoundUI();
  let selL = null, selR = null, done = 0;
  const wrong = [], wrongL = new Set();   // wrongL: the Lithuanian words of the pairs joined wrong (📖 Словарь)
  const L = [...document.querySelectorAll("#mLeft .mt")], R = [...document.querySelectorAll("#mRight .mt")];
  const mark = () => { L.forEach(b => b.classList.toggle("sel", b === selL)); R.forEach(b => b.classList.toggle("sel", b === selR)); };
  const check = () => {
    if (!selL || !selR) return mark();
    const a = selL, b = selR; selL = selR = null; mark();
    if (right[+b.dataset.j].k === +a.dataset.k){
      [a, b].forEach(x => { x.classList.add("ok"); x.disabled = true; });
      if (++done === pairs.length) finish();
    } else {
      const pair = `${a.textContent} → ${b.textContent}`;
      if (!wrong.includes(pair)) wrong.push(pair);   // one wrong pair → one entry in the report, no duplicates
      wrongL.add(+a.dataset.k);
      [a, b].forEach(x => { x.classList.remove("bad"); void x.offsetWidth; x.classList.add("bad"); setTimeout(() => x.classList.remove("bad"), 600); });
    }
  };
  // tapping a Lithuanian word selects it AND plays it (hearing the word doesn't give its translation away)
  L.forEach(b => b.onclick = () => { if (b.disabled) return; say(b.textContent); selL = selL === b ? null : b; check(); });
  R.forEach(b => b.onclick = () => { if (b.disabled) return; selR = selR === b ? null : b; check(); });
  const finish = () => {
    R.filter(b => !b.disabled).forEach(b => { b.classList.add("extra"); b.disabled = true; });   // the decoys: faded, "лишние"
    $("#mLeftNote").textContent = wrong.length ? "Все пары найдены · были ошибки" : decoys.length ? "Все пары найдены · зачёркнутые — лишние" : "Все пары найдены";
    say(s.tg);
    const ws = {}; pairs.forEach((p, k) => { const w = norm(p.w); if (w) ws[w] = wsWorst(ws[w], wrongL.has(k) ? "bad" : "ok"); });
    // the words answered wrong now → red wavy in the solution line (bad = their indexes in tokens(), not the pairs' k)
    const bad = [...wrongL].map(k => pairs[k].i);
    grade(s, wrong.length ? "bad" : "ok", "пары", wrong.length ? wrong.join("; ") : "все пары", 0, null, ws, bad);
  };
}

// step.easy (B2, the first exercise of a new phrase, play.js lessonPlan): no decoy tiles — only the phrase's own words;
// a one-word phrase: pick the word among 2 decoys. Its tiles look lower case (class "lc", css: text-transform — the
// text stays the word itself) unless a name / title: glossed «(имя)» / «(название)» or capital inside the sentence
// (dict.js rules); the first word of the answer gets a capital letter (css .answer .lc:first-child::first-letter).
function renderBuild(s, step){
  const words = tokens(s.tg), easy = !!(step && step.easy && !G.review && !s.warm);
  const pool = [...new Set(G.pack.sentences.flatMap(x=>tokens(x.tg)))].filter(w=>!words.some(v=>v.toLowerCase()===w.toLowerCase()));
  const nExtra = easy ? (words.length > 1 ? 0 : 2) : G.review || s.warm ? 3 : Math.min(3, Math.max(1, words.length-1));   // review / warm-up: pool = its 2–3 chosen distractors
  const extra = shuffle(pool).slice(0, nExtra);
  const tiles = shuffle([...words, ...extra]);
  // easy: lc[w] = the tile looks lower case (not a name)
  const lc = {};
  if (easy){
    const isName = w => G.pack.sentences.some(x => DICT_NAME_MARK.test(String(glossFor(x, w) || "")));
    const shows = dictWordShows(s.tg);
    words.forEach((w, i) => { if (!isName(w) && !(shows[i] && !shows[i].initial && /^\p{Lu}/u.test(w))) lc[w] = 1; });
    extra.forEach(w => { if (!isName(w)) lc[w] = 1; });
  }
  const cls = w => lc[w] ? "tile lc" : "tile";
  let picked = [];
  $("#stage").innerHTML = `
    <div class="task">${!easy ? "🧩 Собери по-литовски" : words.length > 1 ? "🧩 Собери · без лишних слов" : "🧩 Выбери слово по-литовски"}</div>
    ${sceneHTML(s)}
    <div class="nt" style="margin-bottom:12px;color:var(--text)">${esc(s.nt)}</div>
    <div class="answer" id="ans"></div>
    <div class="tiles" id="tiles">${tiles.map((t,i)=>`<button class="${cls(t)}" data-i="${i}">${esc(t)}</button>`).join("")}</div>
    <div class="row" style="margin-top:14px"><button class="btn" id="checkBtn" disabled>Проверить</button></div>
    <div id="fb"></div>`;
  wireScene();
  const redraw = () => {
    $("#ans").innerHTML = picked.map((i,k)=>`<button class="${cls(tiles[i])}" data-k="${k}">${esc(tiles[i])}</button>`).join("");
    document.querySelectorAll("#tiles .tile").forEach(b=>{ const u = picked.includes(+b.dataset.i); b.classList.toggle("used", u); b.tabIndex = u ? -1 : 0; });
    $("#ans").querySelectorAll(".tile").forEach(b=>b.onclick=e=>{
      const k = +b.dataset.k, i = picked.splice(k,1)[0]; redraw();
      // from the keyboard the pressed tile is gone: the one now in its place in the answer, else the tile back in #tiles
      if (!e.detail) (([...$("#ans").querySelectorAll(".tile")][Math.min(k, picked.length - 1)]) || $(`#tiles .tile[data-i="${i}"]`)).focus();
    });
    $("#checkBtn").disabled = !picked.length;
  };
  document.querySelectorAll("#tiles .tile").forEach(b=>b.onclick=e=>{ if(!picked.includes(+b.dataset.i)){ picked.push(+b.dataset.i); say(tiles[+b.dataset.i]); redraw();
    if (!e.detail) tileNext($("#tiles"), b, $("#checkBtn")); }});
  $("#checkBtn").onclick = () => {
    const got = picked.map(i=>tiles[i]).join(" ");
    const ok = norm(got)===norm(s.tg);
    document.querySelectorAll("#stage .tile").forEach(b=>b.disabled=true);
    $("#checkBtn").remove(); say(s.tg);
    grade(s, ok?"ok":"bad", "сборка", got, 0, null, phraseWordRes(s.tg, ok ? "ok" : "bad", got), ok ? null : wrongWordIdx(got, s.tg));
  };
}

// a tile was picked from the keyboard (click with detail 0) and turned .used (transparent, no presses): the focus goes on
// to the next free tile (after it, then from the start), none left → «Проверить» if it can be pressed, else `field`
function tileNext(box, b, ...rest){
  const free = [...box.querySelectorAll(".tile:not(.used)")];
  const el = free.find(t => b.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING) || free[0] || rest.find(x => x && !x.disabled && x.isConnected);
  if (el) el.focus();
}

// ---------- typing helpers (shared by "type" and "listen") ----------
const letterKeysHTML = () => `<div class="row" style="margin-top:8px" id="ltkeys">${LANG.letters.split("").map(c=>`<button class="btn ghost small" data-c="${c}">${c}</button>`).join("")}</div>`;
// typed in Russian layout? convert by key position: тщкшг → noriu (and show the tip #layoutTip)
function wireRuLayout(inp){
  const RU = "йцукенгшщзфывапролдячсмить", EN = "qwertyuiopasdfghjklzxcvbnm";
  inp.oninput = () => {
    if (!/[а-яё]/i.test(inp.value)) return;
    const p = inp.selectionStart;
    inp.value = inp.value.replace(/[а-яё]/gi, ch => {
      const i = RU.indexOf(ch.toLowerCase());
      if (i < 0) return "";
      return ch === ch.toLowerCase() ? EN[i] : EN[i].toUpperCase();
    });
    inp.setSelectionRange(p, p);
    $("#layoutTip").classList.remove("hidden");
  };
}
// the letter buttons of the language (LANG.letters) insert into the field getInput() returns (the focused one)
function wireLetterKeys(getInput){
  document.querySelectorAll("#ltkeys [data-c]").forEach(b=>b.onclick=()=>{
    const inp = getInput();
    const p = inp.selectionStart; inp.value = inp.value.slice(0,p)+b.dataset.c+inp.value.slice(inp.selectionEnd); inp.focus(); inp.setSelectionRange(p+1,p+1);
  });
}

function renderType(s){
  const words = tokens(s.tg);
  // hide the most "interesting" word: prefer glossed & longest; 🎯 a phrase picked for a word (s.focus, review.js) or
  // ⚠️ the wrong word of a problem phrase (s.gap, review.js problemGap) — that word, if it is in the phrase
  const cands = words.map((w,i)=>({w,i,score:w.length+(glossFor(s,w)?5:0)})).sort((a,b)=>b.score-a.score);
  const want = s.focus || s.gap;
  const target = (want && cands.find(c => norm(c.w) === want)) || cands[0];
  let k = -1;
  const shown = s.tg.split(/(\s+)/).map(part=>{
    if (/^\s+$/.test(part)) return part;
    if (!isWordPart(part)) return esc(part);       // a dialogue dash: not a word of tokens()
    k++;
    if (k===target.i){
      const punct = (part.match(/[.,!?;:…"»“)]+$/)||[""])[0];
      return `<span id="blank" style="color:var(--accent);letter-spacing:.08em">${"_".repeat(target.w.length)}</span>${esc(punct)}`;
    }
    return esc(part);
  }).join("");
  const hint = glossFor(s, target.w);
  $("#stage").innerHTML = `
    <div class="task">⌨️ Впиши пропущенное слово</div>
    ${sceneHTML(s)}
    <div class="tg">${shown}</div>
    <div class="nt">${esc(s.nt)}${hint?` <span style="color:var(--accent)">· (${esc(hint)})</span>`:""}</div>
    <div style="margin-top:14px"><input type="text" id="typeIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="слово…"></div>
    <div class="muted type-hint" id="typeHint" style="font-size:13px;margin-top:6px">Печатай латиницей; литовские буквы — кнопками ниже.
      <span id="layoutTip" class="hidden" style="color:var(--accent)">Русская раскладка → перевёл в латиницу автоматически ✨</span></div>
    ${letterKeysHTML()}
    <div class="tiles hidden" id="letters" style="margin-top:10px"></div>
    <div class="row" style="margin-top:12px"><button class="btn" id="checkBtn">Проверить</button><button class="btn ghost small" id="hintBtn">💡 Подсказка</button><button class="btn ghost small" id="skipBtn">Не знаю</button></div>
    <div id="fb"></div>`;
  wireScene();
  const inp = $("#typeIn"); inp.focus();
  wireRuLayout(inp);
  let hints = 0;
  $("#hintBtn").onclick = () => {
    hints++;
    if (hints===1){
      // 1st hint: first letter + length
      $("#blank").textContent = target.w[0] + "_".repeat(target.w.length-1);
      inp.placeholder = `начинается на «${target.w[0]}», ${target.w.length} букв`;
    } else {
      // 2nd hint: scrambled letters to tap
      const L = $("#letters"); L.classList.remove("hidden");
      L.innerHTML = shuffle(target.w.toLowerCase().split("")).map(c=>`<button class="tile">${esc(c)}</button>`).join("");
      L.querySelectorAll(".tile").forEach(b=>b.onclick=e=>{ inp.value += b.textContent; b.classList.add("used"); b.tabIndex = -1;
        if (e.detail) inp.focus(); else tileNext(L, b, $("#checkBtn"), inp); });   // Enter / Space: on to the next letter
      $("#hintBtn").remove();
    }
    inp.focus();
  };
  wireLetterKeys(() => inp);
  const check = (skip) => {
    const v = skip ? "" : inp.value.trim();
    let res = "bad";
    if (norm(v)===norm(target.w)) res = "ok";
    else if (v && plain(v)===plain(target.w)) res = "meh";
    inp.disabled = true; ["#checkBtn","#skipBtn","#ltkeys","#hintBtn","#letters","#typeHint"].forEach(q=>{const e=$(q); if(e) e.remove()});
    say(s.tg);
    // the answer line marks the word that was asked — not the whole phrase
    grade(s, res, "впиши «"+target.w+"»", v||"(не знаю)", hints && res!=="bad" ? hints : 0, [target.i],
          {[norm(target.w)]: hints && res !== "bad" ? "meh" : res}, res === "bad" ? [target.i] : null);   // 📖 only the word of the gap
  };
  $("#checkBtn").onclick = ()=>check(false);
  $("#skipBtn").onclick = ()=>check(true);
  // Enter = "Проверить". preventDefault so the same keystroke can't also press "Дальше" once focus moves there.
  inp.onkeydown = e => { if (e.key !== "Enter") return; e.preventDefault(); if (!e.repeat && !inp.disabled && inp.value.trim()) check(false); };
}

// ---------- translate: "✍️ Переведи на литовский" — only the Russian phrase, the whole Lithuanian one is typed ----------
// Only in review / problems / warm-up, for mature phrases (interval ≥ 7 days) of 1–4 words (reviewExercise).
// No Lithuanian on the screen and no sound before the check (the sound would give the answer away).
// 💡 1st: skeleton — the first letter of each word, the rest as "_" ("K_____ m___ k_____."); 2nd: the first word in full.
// Check: case / punctuation don't matter; no diacritics → "meh"; the same words in another order → "meh" (Lithuanian
// word order is free), the right order is shown; anything else → "bad". Right with a hint → "hint" in SRS.
const TRANSLATE_MAX = 4;
function translateSkeleton(tg, full){   // full: how many first words are shown in full
  let k = -1;
  return tg.split(/(\s+)/).map(part => {
    if (/^\s+$/.test(part) || !isWordPart(part)) return part;
    k++;
    if (k < full) return part;
    return part.replace(/[^\s.,!?;:…"»“„«()\-]/g, (c, i) => i === part.search(/[^.,!?;:…"»“„«()\-]/) ? c : "_");
  }).join("");
}
const sameWords = (a, b, f) => { const x = f(a).split(" ").sort().join(" "), y = f(b).split(" ").sort().join(" "); return !!x && x === y; };
function renderTranslate(s){
  $("#stage").innerHTML = `
    <div class="task">✍️ Переведи на литовский</div>
    <div class="tr-ru">${esc(s.nt)}</div>
    <div class="tr-hint hidden" id="trHint"></div>
    <input type="text" id="trIn" class="linput" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="пиши по-литовски…">
    <div class="muted type-hint" id="typeHint" style="font-size:13px;margin-top:6px">Печатай латиницей; литовские буквы — кнопками ниже.
      <span id="layoutTip" class="hidden" style="color:var(--accent)">Русская раскладка → перевёл в латиницу автоматически ✨</span></div>
    ${letterKeysHTML()}
    <div class="row" style="margin-top:12px"><button class="btn" id="checkBtn">Проверить</button><button class="btn ghost small" id="hintBtn">💡 Подсказка</button><button class="btn ghost small" id="skipBtn">Не знаю</button></div>
    <div id="fb"></div>`;
  const inp = $("#trIn"); inp.focus();
  wireRuLayout(inp);
  wireLetterKeys(() => inp);
  let hints = 0;
  $("#hintBtn").onclick = () => {
    hints++;
    const h = $("#trHint"); h.classList.remove("hidden");
    h.textContent = translateSkeleton(s.tg, hints === 1 ? 0 : 1);
    if (hints >= 2 || tokens(s.tg).length < 2) $("#hintBtn").remove();
    inp.focus();
  };
  const check = (skip) => {
    const v = skip ? "" : inp.value.trim();
    let res = "bad";
    if (norm(v) === norm(s.tg)) res = "ok";
    else if (v && plain(v) === plain(s.tg)) res = "meh";
    const order = res === "bad" && !!v && sameWords(v, s.tg, plain);
    if (order) res = "meh";
    inp.disabled = true; inp.classList.add(res);
    ["#checkBtn","#skipBtn","#ltkeys","#hintBtn","#typeHint"].forEach(q => { const e = $(q); if (e) e.remove(); });
    say(s.tg);   // the sound only now, together with the answer
    grade(s, res, "перевод «" + s.nt + "»", v || "(не знаю)", hints && res !== "bad" ? hints : 0, null,
          phraseWordRes(s.tg, hints && res !== "bad" ? "meh" : res, v), res === "bad" && v ? wrongWordIdx(v, s.tg) : null);
    const f = $("#fb .feedback");   // the right order is shown below it (the solution line)
    if (order && !hints && f && f.firstChild) f.firstChild.textContent = "Почти! Слова верные, порядок другой ↔";
  };
  $("#checkBtn").onclick = () => check(false);
  $("#skipBtn").onclick = () => check(true);
  inp.onkeydown = e => { if (e.key !== "Enter") return; e.preventDefault(); if (!e.repeat && !inp.disabled && inp.value.trim()) check(false); };
}

// ---------- listen: "🎧 Напиши, что услышал" — Lithuanian audio only, no translation until the check ----------
// 1–3 words: the whole phrase is typed. 4+ words: known words stay on their places and 1 (4–5 words) or 2 (6+) hard
// ones are blanks: not function words / short ones (duewords.js DUE_STOP), not names inside the phrase, not forms the
// player already knows (in an SRS card with interval ≥ 7 days); the longest first. All known → 1 blank, the longest word.
// Can't listen now (🔇) → listening pauses for 1 hour and the step becomes build / type (review.js listenFallback).
const LISTEN_PAUSE_KEY = "ltq_listen_off", LISTEN_PAUSE_MS = 3600 * 1000, LISTEN_KNOWN_DAYS = 7;
const listenPausedUntil = () => +store.get(LISTEN_PAUSE_KEY, 0) || 0;
const listenOn = () => soundMode !== "off" && Date.now() >= listenPausedUntil();
function knownForms(){
  const k = new Set();
  Object.values(SRS.deck).forEach(c => { if (c.interval >= LISTEN_KNOWN_DAYS) tokens(c.tg).forEach(w => k.add(norm(w))); });
  return k;
}
/** null for a short phrase (type all of it), else the indexes (in tokens) of the words to hide, in phrase order. */
function listenBlanks(s){
  const words = tokens(s.tg);
  if (words.length <= 3) return null;
  const want = s.focus || s.gap;                                         // 🎯 / ⚠️ the blank on the target word only
  const fi = want ? words.findIndex(w => norm(w) === want) : -1;
  if (fi >= 0) return [fi];
  const known = knownForms();
  const meaningful = ({w}) => { const p = plain(w); return p.length >= 3 && !DUE_STOP.has(p); };
  const all = words.map((w, i) => ({w, i}));
  const hard = all.filter(x => meaningful(x) && !(x.i > 0 && /^[A-ZĄČĘĖĮŠŲŪŽ]/.test(x.w)) && !known.has(norm(x.w)));
  const pool = hard.length ? hard : (all.filter(meaningful).length ? all.filter(meaningful) : all);
  const n = hard.length && words.length >= 6 ? 2 : 1;
  return [...pool].sort((a, b) => b.w.length - a.w.length || a.i - b.i).slice(0, n).map(x => x.i).sort((a, b) => a - b);
}
function renderListen(s){
  const blanks = listenBlanks(s), words = tokens(s.tg);
  let k = -1;
  const line = blanks ? s.tg.split(/(\s+)/).map(part => {
    if (/^\s+$/.test(part)) return part;
    if (!isWordPart(part)) return esc(part);
    k++;
    if (!blanks.includes(k)) return esc(part);
    const punct = (part.match(/[.,!?;:…"»“)]+$/) || [""])[0];
    return `<input type="text" class="lgap" data-k="${k}" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:${Math.max(5, words[k].length + 3)}ch">${esc(punct)}`;
  }).join("") : "";
  $("#stage").innerHTML = `
    <div class="task">🎧 Напиши, что услышал</div>
    <div class="listen-play"><button class="lbig sndbtn" id="lSay" title="Повторить">🔊</button>
      <button class="btn ghost small sndbtn" id="lSlow">🐢 Медленно</button></div>
    ${blanks ? `<div class="tg listen-lt">${line}</div>`
             : `<input type="text" id="lIn" class="linput" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="пиши по-литовски…">`}
    <div class="muted type-hint" id="typeHint" style="font-size:13px;margin-top:6px">Печатай латиницей; литовские буквы — кнопками ниже.
      <span id="layoutTip" class="hidden" style="color:var(--accent)">Русская раскладка → перевёл в латиницу автоматически ✨</span></div>
    ${letterKeysHTML()}
    <div class="row" style="margin-top:12px"><button class="btn" id="checkBtn">Проверить</button><button class="btn ghost small" id="skipBtn">Не знаю</button></div>
    <button class="linkbtn" id="noListenBtn">🔇 Не могу сейчас слушать</button>
    <div id="fb"></div>`;
  $("#noListenBtn").onclick = pauseListening;
  applySoundUI();
  const inputs = blanks ? [...document.querySelectorAll(".lgap")] : [$("#lIn")];
  const targets = blanks ? blanks.map(i => words[i]) : [s.tg];
  let last = inputs[0];
  inputs.forEach((inp, i) => {
    wireRuLayout(inp);
    inp.onfocus = () => { last = inp; };
    // Enter: in a blank → the next empty one; when all are filled → "Проверить". The keystroke never presses "Дальше".
    inp.onkeydown = e => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      if (e.repeat || inp.disabled) return;
      const empty = inputs.find(x => !x.value.trim());
      if (empty) { if (inp.value.trim()) empty.focus(); return; }
      check(false);
    };
  });
  wireLetterKeys(() => last);
  // after 🔊 / 🐢 the cursor goes back to the field — the player keeps typing what they just heard
  $("#lSay").onclick = () => { say(s.tg); if (!last.disabled) last.focus(); };
  $("#lSlow").onclick = () => { say(s.tg, true); if (!last.disabled) last.focus(); };
  inputs[0].focus();
  const check = (skip) => {
    const vals = inputs.map(x => skip ? "" : x.value.trim());
    const res1 = vals.map((v, i) => norm(v) === norm(targets[i]) ? "ok" : v && plain(v) === plain(targets[i]) ? "meh" : "bad");
    const res = res1.includes("bad") ? "bad" : res1.includes("meh") ? "meh" : "ok";
    inputs.forEach((x, i) => { x.disabled = true; x.classList.add(res1[i]); });
    ["#checkBtn","#skipBtn","#ltkeys","#noListenBtn","#typeHint"].forEach(q => { const e = $(q); if (e) e.remove(); });
    say(s.tg);
    // blanks → the answer line marks the words that were asked; a short phrase was typed whole → nothing marked
    // 📖 each gap on its own; a short phrase typed whole — word by word
    const ws = {};
    if (blanks) targets.forEach((t, i) => { const k = norm(t); if (k) ws[k] = wsWorst(ws[k], res1[i]); });
    else Object.assign(ws, typedWordRes(vals[0], s.tg));
    const bad = blanks ? blanks.filter((b, i) => res1[i] === "bad") : (res === "bad" && vals[0] ? wrongWordIdx(vals[0], s.tg) : null);
    grade(s, res, "на слух «" + targets.join(" … ") + "»", skip || !vals.some(Boolean) ? "(не знаю)" : vals.join(" … "), 0, blanks, ws, bad);
  };
  $("#checkBtn").onclick = () => check(false);
  $("#skipBtn").onclick = () => check(true);
  say(s.tg);   // the phrase plays at once
}
// 🔇 "Не могу сейчас слушать": listening off for an hour; this step and every not answered listening step of the
// lesson / review become build / type; the step is drawn again. "Включить" (listenResume) turns it back on.
function pauseListening(){
  store.set(LISTEN_PAUSE_KEY, Date.now() + LISTEN_PAUSE_MS);
  if (G) G.queue.forEach((q, i) => { if (q.type === "listen" && !(G.answers && G.answers[i])) listenFallback(q); });
  stopSound(); saveSession(); next();
}
function listenResume(){ store.set(LISTEN_PAUSE_KEY, 0); document.querySelectorAll(".listen-off").forEach(e => e.remove()); }
// "🎧 Аудирование выключено до 14:30 · Включить" — over the exercises and on the home screen while it is paused
function listenOffHTML(){
  const until = listenPausedUntil();
  if (until <= Date.now() || soundMode === "off") return "";
  return `<div class="listen-off">🎧 Аудирование выключено до ${new Date(until).toLocaleTimeString("ru", {hour: "2-digit", minute: "2-digit"})}
    <button class="linkbtn" data-listen-on>Включить</button></div>`;
}
function wireListenOff(root){ (root || document).querySelectorAll("[data-listen-on]").forEach(b => b.onclick = listenResume); }
